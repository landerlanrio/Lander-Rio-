"""Local journey integration. Real site documents and Chromium, all requests intercepted."""
from pathlib import Path
from urllib.parse import urlsplit
import os,sys,json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
site=(Path(sys.argv[1]) if len(sys.argv)>1 else root/'site').resolve()
host='https://landerrio.com.br'
shortcut=next(q for q in (site/'_redirects').read_text().splitlines() if q.startswith('/90/ ')).split()
assert shortcut[1:]==['/conteudos/descanso-entre-series-hipertrofia/', '302']
events=('whatsapp_open_click','commercial_request_saved')
def check(browser,width,height,start,channel):
    view=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500,locale='pt-BR',timezone_id='America/Sao_Paulo',reduced_motion='reduce',service_workers='block',java_script_enabled=start!='manual')
    posts=[]; leads=[]; errors=[]; refused=[]; waiting=[]
    def router(r):
        req=r.request
        u=urlsplit(req.url)
        if u.hostname=='us.i.posthog.com' and req.method=='POST':
            posts.append(req.post_data_json)
            return r.fulfill(json={},headers={'Access-Control-Allow-Origin':host})
        if u.hostname=='www.googletagmanager.com' and req.method=='GET':
            return r.fulfill(body='',content_type='application/javascript')
        if u.hostname=='landerrio.com.br' and req.method=='POST' and u.path=='/api/commercial/lead':
            leads.append(req.post_data_json)
            if start=='conflito' and len(leads)==1:
                waiting.append(r)
                return
            if start=='conflito':
                return r.fulfill(status=200,json={'ok':True,'saved':True,'duplicate':True,'receipt':'LR-'+'A'*32})
            return r.fulfill(status=201,json={'ok':True,'saved':True,'duplicate':False,'receipt':'LR-'+'A'*32})
        if u.hostname=='landerrio.com.br' and req.method=='GET':
            f=(site/u.path.lstrip('/')).resolve()
            if f.is_dir():f=f/'index.html'
            if f.is_file() and site in f.parents:return r.fulfill(path=str(f))
        refused.append((u.hostname,u.path))
        return r.abort()
    view.route('**/*',router)
    page=view.new_page()
    page.set_default_timeout(5200)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""document.addEventListener('click', e=>{
      if(e.target.closest('a[data-wa],a[data-wa-web]'))e.preventDefault()
    },true)""")
    def act(s):
        item=page.locator(s).first
        if width<500:item.tap()
        else:item.click()
    def params():
        return page.evaluate("()=>(window.dataLayer||[]).filter(a=>a[0]==='event').map(a=>({event:a[1],...a[2]}))")
    try:
        if start=='manual':
            page.goto(host+'/'+channel+'/')
            assert page.locator('[data-commercial-request]').is_hidden()
            assert page.locator('[data-request-fallback] [data-wa]').first.is_visible()
            assert page.locator('[data-wa][data-placement=hero]').first.is_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not posts and not leads and not errors and not refused
            return 'sem JavaScript'
        if start=='conflito':
            page.goto(host+'/'+channel+'/')
            act('[data-choice=granted]')
            other='varejo' if channel=='atacado' else 'atacado'
            act('.r2-actions [href="#solicitacao"]')
            page.select_option('#request-intent','envio')
            page.fill('#request-email','journey-probe@example.invalid')
            page.check('[name=privacy_ack]')
            submit='[data-commercial-request] [type=submit]'
            with page.expect_request('**/api/commercial/lead'):
                act(submit)
            page.wait_for_selector('[data-commercial-request][aria-busy=true]',state='attached')
            assert page.locator('#request-profile').is_disabled()
            act('.r2-switch [href="#consulta"]')
            page.select_option('#profile-select',other)
            page.select_option('#subject-select','suporte')
            waiting.pop().fulfill(status=409,json={'ok':False,'error':'idempotency_conflict'})
            page.wait_for_selector('[data-commercial-request][aria-busy=false]',state='attached')
            act('.r2-switch [href="#solicitacao"]')
            assert page.locator('#request-profile').is_enabled()
            page.locator('#city-input').dispatch_event('input')
            assert page.input_value('#request-profile')==channel and page.input_value('#request-intent')=='envio'
            assert channel in page.locator('[data-request-help] [data-wa]').first.get_attribute('href')
            page.select_option('#request-intent','orcamento')
            assert page.input_value('#profile-select')==channel and page.input_value('#subject-select')=='orcamento'
            page.select_option('#request-intent','envio')
            act(submit)
            page.wait_for_selector('[data-commercial-request][aria-busy=false]',state='attached')
            assert len(leads)==2 and leads[0]==leads[1]
            assert not any(r['event'] in events for r in params()+posts)
            assert not errors and not refused
            return '409 → perfil preservado → 200, sem recontagem'
        # guia_descanso.py exercises both loopback 302s. Resolve the rule here to keep all browser traffic intercepted.
        page.goto(host+(shortcut[1] if start=="90" else "/"+start+"/"))
        assert not posts and not params()
        act('[data-choice=granted]')
        if start=='90':
            assert page.url==host+shortcut[1]
            assert page.locator('article.ba-prose').is_visible()
            assert page.locator('[data-clock], [data-game]').count()==0
            act('.guia-acoes [href="/"]')
        else:
            if start=='dieta':act('#startBtn')
            else:
                for k,v in [('idade','30'),('altura','175'),('peso','70')]:page.fill('[name='+k+']',v)
                act('#next-btn')
            assert len([r for r in params() if r['event']=='utility_started'])==1
            page.goto(host+'/')
        page.wait_for_url(host+'/')
        act(f'a[data-placement=hero][data-profile={channel}]')
        page.wait_for_url(host+'/'+channel+'/')
        act('[data-placement=hero][data-wa]')
        assert len(view.pages)==1
        act('.r2-actions [href="#solicitacao"]')
        assert page.input_value('#request-profile')==channel
        page.fill('#request-email','journey-probe@example.invalid')
        page.check('[name=privacy_ack]')
        act('[data-commercial-request] [type=submit]')
        page.wait_for_selector('[data-commercial-request][aria-busy=false]',state='attached')
        page.wait_for_timeout(150)
        assert len(leads)==1 and leads[0]['profile']==channel
        assert not errors and not refused,(errors,refused)
        expected='direct' if start=='90' else 'after_utility'
        for data in (params(),posts):
            assert [r['event'] for r in data if r['event'] in events]==list(events)
            assert not any(k in json.dumps(data) for k in ('journey-probe','LR-'+'A'*32,leads[0]['request_id']))
            for r in data:
                if r['event'] in events:
                    d=r.get('properties',r)
                    assert d['profile']==channel and d['contact_path']==expected and d['measurement_version']=='web-20261222-v4'
        assert len([r for r in posts if r['event']=='utility_started'])==int(start!='90')
        assert len({r['properties']['$session_id'] for r in posts})==1
        assert not any(r['event'] in ('generate_lead','utility_registration_confirmed') for r in params()+posts)
        return expected
    finally:view.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=["--no-proxy-server","--disable-gpu",'--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'])
        print('Chromium',b.version,flush=True)
        for w,h in [(320,568),(390,844),(1440,900)]:
            for start,channel in [('conflito','atacado'),('conflito','varejo'),('90','varejo'),('90','atacado'),('treino','varejo'),('dieta','atacado'),('manual','atacado'),('manual','varejo')]:
                mode=check(b,w,h,start,channel)
                print(f'PASS {w}x{h} • {start} → {channel} • {mode}',flush=True)
        b.close()
