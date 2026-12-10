"""Test local planners and the diary with Playwright and simulated registrations.

If BASE is omitted, start a loopback server in-process for site/.
Set INTEGRATED=0 to isolate the two planners when the diary is unavailable.
ENGINES defaults to "webkit firefox". WIDTHS defaults to "360 390 430".
"""
from urllib.parse import urlsplit
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parent.parent
front=root/"site" if (root/"site").is_dir() else root/"src/site"
integrated=os.environ.get('INTEGRATED','1' if (front/'meu-treino/index.html').exists() or "BASE" in os.environ else '0')=='1'
if "BASE" not in os.environ:
    from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
    import threading
    class Local(SimpleHTTPRequestHandler):
        def __init__(self,*args,**kwargs):super().__init__(*args,**kwargs,directory=str(front))
        def log_message(self,*args):pass
    server=ThreadingHTTPServer(("127.0.0.1",0),Local)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    BASE=f"http://127.0.0.1:{server.server_port}"
else:
    BASE=os.environ["BASE"].rstrip("/")
assert urlsplit(BASE).hostname in ("localhost","127.0.0.1","::1")
def planner_test(browser,engine,width):
    ctx=browser.new_context(viewport={"width":width,"height":844},locale="pt-BR",service_workers="block",reduced_motion="reduce")
    ctx.set_default_timeout(9000)
    page=ctx.new_page()
    # Read the handoff before the app consumes it and replaces the URL fragment.
    page.add_init_script("""{
      if(location.pathname==='/meu-treino/'){
        const k=location.hash==='#importar'?'workout':'food';
        window.handoff={fragment:location.hash,data:JSON.parse(localStorage.getItem('lr.import.'+k+'.v1'))};
      }
    }""")
    log=[]
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(f'HTTP {r.status} {urlsplit(r.url).path}') if r.status>=400 else None)
    def intercept(route):
        request=route.request
        path=urlsplit(request.url).path
        if not request.url.startswith(BASE+'/'):
            errors.append('Unexpected external request: '+urlsplit(request.url).netloc)
            return route.abort()
        if path in ('/api/workout/lead','/api/nutrition/lead'):
            log.append((path,request.post_data_json))
            return route.fulfill(json={"ok":True,"id":"11111111-1111-4111-8111-111111111111"})
        if path=='/meu-treino/' and not integrated:
            return route.fulfill(content_type="text/html",body='<!doctype html><title>Stub de destino</title>')
        if request.method!='GET':
            errors.append('Unexpected non-GET request: '+path)
            return route.abort()
        route.continue_()
    page.route("**/*",intercept)
    L=page.locator
    def fit():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (page.url,width)
    def shot(name):
        if os.getenv("INTEGRATION_IMAGES") and engine=='webkit':
            page.screenshot(path=os.path.join(os.environ["INTEGRATION_IMAGES"],f'{name}-{width}.png'))
    page.goto(BASE+'/ferramentas/')
    page.add_style_tag(content='html,body{scroll-behavior:auto!important}*{transition:none!important}')
    L('button[data-choice=denied]').click()
    fit()
    expect(L('a.lr-perf-link')).to_have_attribute("href","/meu-treino/")
    shot('tools')
    for key in ('workout','food'):
        tr=key=='workout'
        url=BASE+('/treino/' if tr else '/dieta/')
        page.goto(url)
        page.add_style_tag(content='html,body{scroll-behavior:auto!important}*{transition:none!important}')
        expect(L('.lr-perf-tab')).to_be_visible()
        expect(L('.lr-perf-tab')).to_have_attribute("href","/meu-treino/")
        fit()
        shot(key)
        prefix='#training-lead-' if tr else '#field-'
        form='#training-lead-form' if tr else '#leadForm'
        cta='#performance-'+key
        storage='lr.import.'+key+'.v1'
        if tr:
            for i in range(3):L('#next-btn').click()
            L('#submit-btn').click()
        else:
            L('#demoBtn').click()
            for i in range(8):L('#nextBtn').click()
        expect(L(form)).to_be_visible()
        expect(L(cta)).to_be_hidden()
        L(cta).evaluate("b=>b.click()")
        assert not page.evaluate('k=>localStorage.getItem(k)',storage)
        assert len(log)==int(not tr)
        L(prefix+'name').fill('Teste Local')
        L(prefix+'whatsapp').fill('21999999999')
        L(prefix+'email').fill('qa@example.invalid')
        L(form+' [name=consent_access]').check()
        L(form+' button[type=submit]').click()
        expect(L(cta)).to_be_visible()
        path,payload=log[-1]
        assert path==('/api/workout/lead' if tr else '/api/nutrition/lead')
        assert payload['consent_access'] and not payload['consent_marketing']
        assert not set(payload).difference({'name','whatsapp','email','consent_access','consent_marketing','source_page','created_at'})
        if tr:
            L('#day-tabs button').nth(1).click()
            expect(L('#day-tabs button').nth(1)).to_have_attribute('aria-pressed','true')
            exercise=L('#day-card tr:nth-child(1) td:nth-child(2)').first.evaluate('e=>e.firstChild.textContent')
        else:
            meal=L('.meal-card').first.locator('h3').inner_text()
            food=L('.meal-card .food-row strong').first.inner_text()
        fit()
        L(cta).evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})')
        shot(key+'-result')
        page.evaluate("""()=>{window.restoreSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if (k.startsWith("lr.import.")) throw new Error("Quota exceeded");return window.restoreSet.call(this,k,v)}}""")
        L(cta).click()
        expect(L(cta+'-status')).not_to_be_empty()
        assert page.url==url and not page.evaluate('k=>localStorage.getItem(k)',storage)
        page.evaluate('()=>{Storage.prototype.setItem=window.restoreSet}')
        with page.expect_navigation(url=BASE+'/meu-treino/**',wait_until='domcontentloaded'):
            L(cta).click()
        handoff=page.evaluate('window.handoff')
        assert handoff['fragment']==('#importar' if tr else '#alimentacao')
        data=handoff['data']
        if integrated:
            page.wait_for_url(BASE+'/meu-treino/'+('#session' if tr else '#food'))
            page.wait_for_function('k=>!localStorage.getItem(k)',arg=storage)
            imported=page.evaluate("JSON.parse(localStorage.getItem('lr.performance.v1'))")
            if tr:
                assert imported['selected']==1 and imported['active']['day']==2
                assert imported['active']['exercises'][0]['name']==exercise
                assert imported['sessions']==data['sessions']
                L('[data-field=kg][data-index="0"]').fill('24,5')
                L('[data-field=reps][data-index="0"]').fill('8')
                L('[data-log="0"]').click()
                expect(L('[data-log="0"]')).to_have_attribute("aria-pressed","true")
                imported=page.evaluate("JSON.parse(localStorage.getItem('lr.performance.v1'))")
            else:
                assert imported['meals']==data['meals']
                assert imported['active']['day']==2
            first=imported['active']['exercises'][0]['logs'][0]
            assert first['done'] and int(first['reps'])==8 and float(str(first['kg']).replace(',','.'))==24.5
            fit()
            shot(key+'-app')
            page.reload()
            saved=page.evaluate("JSON.parse(localStorage.getItem('lr.performance.v1'))")
            assert imported['active']==saved['active']
            assert imported['meals']==saved['meals']
        if tr:
            assert set(data)=={'sessions','selectedDay'} and data['selectedDay']==1
            assert len(data['sessions'])==4 and data['sessions'][1]['exercises'][0]['name']==exercise
            for session in data['sessions']:
                assert set(session)=={'name','day','exercises'}
                for ex in session['exercises']:
                    assert set(ex)=={'name','label','rir','reps','rest','sets'}
        else:
            assert set(data)=={'meals'} and len(data['meals'])==5
            assert data['meals'][0]['name']==meal and data['meals'][0]['items'][0].startswith(food)
            for m in data['meals']:
                assert set(m)=={'name','items'} and len(m['items'])>0
                assert all(isinstance(i,str) and ' g' in i for i in m['items'])
        assert not any(secret in json.dumps(data) for secret in ('Teste Local','qa@example.invalid','21999999999'))
    assert not errors and len(log)==2,(errors,len(log))
    print(f'PASS {engine} {width} px, diary={"integrated" if integrated else "stub"}, 3 entry points, both gates, transfers, minimum fields, quota failures and no external request.',flush=True)
    ctx.close()
if __name__=='__main__':
    with sync_playwright() as p:
        for engine in os.getenv('ENGINES','webkit firefox').split():
            browser=getattr(p,engine).launch(**({'executable_path':os.getenv("CHROMIUM")} if engine=='chromium' and os.getenv("CHROMIUM") else {}))
            try:
                for width in map(int,os.getenv("WIDTHS","360 390 430").split()):planner_test(browser,engine,width)
            finally:browser.close()
