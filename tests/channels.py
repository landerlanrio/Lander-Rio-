"""Browser checks for the local retail and wholesale pages. All requests are intercepted.
Run python tests/channels.py /path/to/site with Playwright and CHROMIUM if needed.
"""
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit, parse_qs, unquote
from playwright.sync_api import sync_playwright

HOST='https://landerrio.com.br'
BASE=Path(__file__).resolve().parents[1]
SITE=Path(sys.argv[1] if len(sys.argv)>1 else (BASE/'work/site' if (BASE/'work/site').is_dir() else BASE/'site')).resolve()
SIZES=[(320,568),(390,844),(1440,900)]
RECEIPT='LR-'+'A'*32
CASES=[(201,False),(200,True),(201,True),(200,False),(201,None)]
def run(browser, width, height, profile, code, dup, optin=True, first_error=True):
    errors=[]; lead=[]; posts=[]; blocked=[]
    ctx=browser.new_context(viewport={'width':width,'height':height},
        is_mobile=width<500,has_touch=width<500,locale='pt-BR',service_workers='block')
    def route(r):
        req=r.request
        u=urlsplit(req.url)
        if u.hostname=='us.i.posthog.com' and req.method=='POST':
            posts.append(req.post_data_json)
            return r.fulfill(status=200,json={})
        if u.hostname=='www.googletagmanager.com' and req.method=='GET':
            return r.fulfill(status=200,content_type='application/javascript',body='/* inert SDK */')
        if u.hostname=='landerrio.com.br':
            if req.method=='POST' and u.path=='/api/commercial/lead':
                lead.append(req.post_data_json)
                if first_error and len(lead)==1:
                    return r.fulfill(status=503,json={'ok':False,'saved':False})
                return r.fulfill(status=code,json={'ok':True,'saved':True,'receipt':RECEIPT,'duplicate':dup})
            if req.method=='GET':
                f=(SITE/u.path.lstrip('/')).resolve()
                if f.is_dir(): f=f/'index.html'
                if SITE in f.parents and f.is_file():return r.fulfill(path=str(f))
        blocked.append((u.hostname,u.path))
        return r.abort()
    ctx.route('**/*',route)
    p=ctx.new_page()
    p.set_default_timeout(3600)
    p.on('pageerror',lambda e:errors.append(str(e)))
    def act(selector):
        control=p.locator(selector).first
        control.tap() if width<500 else control.click()
    def navigate(selector,hash_):
        act(selector)
        p.wait_for_url(lambda u:u.endswith(hash_))
        p.wait_for_timeout(550)
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth === innerWidth')
    def link(selector):
        return urlsplit(p.locator(selector).first.get_attribute('href'))
    def text(selector):
        return parse_qs(link(selector).query)['text'][0]
    def capture(label):
        if os.getenv('LR_SCREENSHOTS') and width<500 and profile=='varejo' and code==201 and not dup:
            p.screenshot(path=str(Path(os.environ['LR_SCREENSHOTS'])/f'channel-{width}-{label}.png'))
    try:
        p.goto(HOST+'/'+profile+'/')
        p.evaluate('document.fonts.ready')
        fits()
        assert profile in text('[data-wa][data-placement=hero]')
        assert text('[data-wa][data-placement=hero]')==p.locator('#message-preview').text_content()
        navigate('.r2-actions [href="#solicitacao"]','#solicitacao')
        capture('mail')
        fits()
        visible=p.evaluate("""()=>['#request-profile','#request-intent','#request-email'].map(s=>{
         const e=document.querySelector(s), b=e.getBoundingClientRect(), notice=document.querySelector('#lr-privacy').getBoundingClientRect();
         return [s,Math.ceil(b.bottom),Math.floor(notice.top),b.top>=0 && b.bottom<=notice.top && e.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))]
         })""")
        assert all(v[3] for v in visible),visible
        for selector in ('#request-name','[name=privacy_ack]','[data-commercial-request] [type=submit]','#request-email'):
            p.focus(selector)
            p.wait_for_function("""s=>{
             const e=document.querySelector(s), b=e.getBoundingClientRect(), notice=document.querySelector('#lr-privacy').getBoundingClientRect();
             return b.top>=0 && b.bottom<=notice.top && e.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))
            }""",arg=selector)
        assert p.input_value('#request-profile')==profile
        p.select_option('#request-intent','suporte')
        navigate('.r2-switch [href="#consulta"]','#consulta')
        assert p.input_value('#subject-select')=='suporte'
        act('[data-choice='+('granted' if optin else 'denied')+']')
        p.select_option('#profile-select','geral')
        navigate('.r2-switch [href="#solicitacao"]','#solicitacao')
        assert not p.input_value('#request-profile') and not p.evaluate("document.querySelector('#request-profile').validity.valid")
        assert not p.evaluate("document.querySelector('[data-commercial-request]').reportValidity()") and not lead
        assert 'varejo ou atacado' in p.inner_text('[role=status].request-status')
        p.select_option('#request-profile',profile)
        navigate('.r2-switch [href="#consulta"]','#consulta')
        assert p.input_value('#profile-select')==profile
        other='atacado' if profile=='varejo' else 'varejo'
        if profile=='atacado':
            p.select_option('#reseller-volume-select',index=2)
            assert '10 a 29' in text('[data-placement=optional-context]')
        p.select_option('#profile-select',other)
        assert p.is_visible('#reseller-volume-select')==(other=='atacado')
        if other=='atacado':
            p.select_option('#reseller-volume-select',index=3)
            assert '30 a 49' in text('[data-placement=optional-context]')
        p.select_option('#subject-select','envio')
        act('#consulta details:not(.r2-alternatives) summary')
        p.fill('#city-input','Cidade de teste')
        msg=p.inner_text('#message-preview')
        assert other in msg and 'entrega' in msg and 'Cidade de teste' in msg and '10 a 29' not in msg, msg
        assert other in p.inner_text('[data-wa-label]') and other in p.inner_text('[data-wa-heading]')
        placement = 'mobile-sticky' if width <= 760 else 'floating'
        for s in ('[data-wa][data-placement=hero]','[data-placement=closing]','[data-placement=optional-context]',f'[data-placement={placement}]','[data-wa-web]'):
            assert text(s)==msg,s
            assert p.locator(s).first.get_attribute('data-profile')==other
            # Exercise the tracking handler but cancel link navigation at the source.
            p.locator(s).first.evaluate("""a=>{
              a.addEventListener('click',e=>e.preventDefault(),{once:true});
              a.click()
            }""")
            assert ('Ref. LR-' in text(s))==optin
        assert not lead and len(ctx.pages)==1
        mail=unquote(link('#consulta a[href^="mailto:"]').query)
        assert other.upper() in mail and 'Cidade de teste' not in mail
        navigate('.r2-switch [href="#solicitacao"]','#solicitacao')
        assert p.input_value('#request-profile')==other
        assert p.input_value('#request-intent')=='envio'
        assert p.locator('[data-commercial-request]').get_attribute('data-profile')==other
        capture('switched')
        p.fill('#request-email','channel-canary@example.invalid')
        assert not p.locator('[name=privacy_ack]').is_checked() and not p.locator('[name=privacy_ack]').evaluate('e=>e.validity.valid')
        p.check('[name=privacy_ack]')
        submit='[data-commercial-request] [type=submit]'
        act(submit)
        p.wait_for_selector('[data-commercial-request][aria-busy=false]',state='attached')
        assert len(lead)==1
        first=lead[0]
        assert first['profile']==other and first['intent']=='envio' and first['origin']['page_path']=='/'+profile+'/'
        assert 'Cidade de teste' not in json.dumps(lead) and '30 a 49' not in json.dumps(lead)
        if first_error:
            assert RECEIPT not in p.inner_text('[role=status].request-status')
            assert not any(x['event']=='commercial_request_saved' for x in posts)
            assert p.evaluate('''args=>sessionStorage.getItem("lr_commercial_request_id_"+args[0])===args[1]''',[other,first['request_id']])
            assert other in text('[data-request-help] [data-wa]')
            assert 'Cidade de teste' not in text('[data-request-help] [data-wa]')
            navigate('.r2-switch [href="#consulta"]','#consulta')
            p.select_option('#profile-select',profile)
            p.select_option('#subject-select','consulta')
            navigate('.r2-switch [href="#solicitacao"]','#solicitacao')
            assert p.input_value('#request-profile')==other and p.input_value('#request-intent')=='envio'
            assert p.locator('#request-profile').is_disabled()
            act(submit)
            p.wait_for_selector('[data-commercial-request][aria-busy=false]',state='attached')
            assert lead==[first,first]
        assert RECEIPT in p.inner_text('[role=status].request-status')
        assert p.locator(submit).is_disabled()
        p.wait_for_timeout(100)
        events=p.evaluate("""()=>(window.dataLayer||[]).filter(x=>x[0]==='event').map(x=>({event:x[1],...x[2]}))""")
        for dest in (events,posts):
            saved=[x for x in dest if x['event']=='commercial_request_saved']
            assert len(saved)==int(optin and code==201 and dup is False),(len(saved),optin,code,dup)
            clicks=[x.get('properties',x) for x in dest if x['event']=='whatsapp_open_click']
            assert len(clicks)==(5 if optin else 0)
            if clicks:
                assert {x['placement'] for x in clicks}=={'hero','closing','optional-context',placement,'whatsapp-web'}
            for item in saved+clicks:
                params=item.get('properties',item)
                assert params.get('profile')==other and params.get('contact_path')=='direct'
            assert not any(value in json.dumps(dest) for value in ('channel-canary', RECEIPT, 'Cidade de teste','30 a 49',first['request_id']))
        fits()
        assert not errors and not blocked,(errors,blocked)
        return dict(size=f'{width}x{height}',from_profile=profile,to_profile=other,
            top_notice=visible[2][2],bottom_email=visible[2][1],status=code,duplicate=dup,
            consent=optin,attempts=len(lead),click_events_per_destination=len(clicks),
            new_saved_events_per_destination=len(saved),result='OK')
    finally:
        ctx.close()
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,
           args=['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--disable-gpu'])
        print('Chromium',b.version,flush=True)
        for w,h in SIZES:
            for profile in ('varejo','atacado'):
                print(json.dumps(run(b,w,h,profile,201,False)),flush=True)
        for code,dup in CASES[1:]:
            print(json.dumps(run(b,390,844,'atacado',code,dup)),flush=True)
        print(json.dumps(run(b,320,568,'atacado',201,False,optin=False,first_error=False)),flush=True)
        b.close()
