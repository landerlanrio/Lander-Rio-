"""Playwright 1.x. python3 commercial.py ../release/site commercial.json. Requests entirely mocked."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json, mimetypes, os, sys, hashlib, traceback
from urllib.parse import urlsplit,parse_qs
from datetime import datetime,timezone
ROOT=Path(sys.argv[1]).resolve()
OUT=Path(sys.argv[2])
CSP=next(line.split(':',1)[1].strip() for line in (ROOT/'_headers').read_text().splitlines() if 'Content-Security-Policy:' in line)
BASE='https://landerrio.com.br'
GTM='www.googletagmanager.com'
PH='us.i.posthog.com'
CORSH={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST,OPTIONS'}
EXAMPLE='sandbox-lr-98222@example.invalid'
NAME='Auditoria LR38261'
RECEIPT='LR-'+'B'*32
ACCEPTED=(200,dict(ok=True,saved=True,receipt=RECEIPT))
R={'utc':datetime.now(timezone.utc).isoformat(),'files':{s:hashlib.sha256((ROOT/'assets'/s).read_bytes()).hexdigest() for s in ['commercial-request.js','radar-v21.js','ga4-intent.js','ga4-config.js','measurement-v23-2.js','commerce-v21.js','commerce-v23-1.js']},'scenarios':[]}
class Scenario:
 def __init__(self,browser,name,path,consent=None,width=390):
  self.ctx=browser.new_context(viewport={'width':width,'height':844},has_touch=True,is_mobile=width<800,locale='pt-BR',service_workers='block',reduced_motion='reduce')
  self.ctx.set_default_timeout(5000)
  self.log={'scenario':name,'path':path,'width':width,'assertions':{},'errors':[],'unexpected':[],'mocked':[]}
  R['scenarios'].append(self.log)
  self.ph=[];self.gtm=[];self.posts=[];self.queue=[]
  self.ctx.route('**/*',self.handle)
  if consent: self.ctx.add_init_script("localStorage.setItem('lr_measurement_consent_v20','"+consent+"')")
  self.page=self.open(path+'?utm_source=ig&utm_medium=organic&utm_campaign=lr-123456&email='+EXAMPLE+'&q=privado1234')
 def open(self,path):
  p=self.ctx.new_page()
  p.on('pageerror',lambda e:self.log['errors'].append(str(e)[:100]))
  p.on('console',lambda m: self.log['errors'].append(m.text[:160]) if m.type=='error' and 'Failed to load resource' not in m.text and 'net::ERR_FAILED' not in m.text else None)
  p.goto(BASE+path)
  return p
 def handle(self,r):
  q=r.request; u=urlsplit(q.url)
  if u.hostname==GTM and u.path=='/gtag/js' and q.method=='GET':
   self.gtm.append(q.url);return r.fulfill(status=200,content_type='application/javascript',body='/* gtag.js deliberately stubbed. Inspect queue only. */')
  if u.hostname==PH and u.path=='/i/v0/e/':
   if q.method=='OPTIONS':return r.fulfill(status=204,headers=CORSH)
   if q.method=='POST':
    data=q.post_data_json
    self.ph.append((data['event'],data['properties']))
    return r.fulfill(status=200,headers=CORSH,json={'status':1})
  if u.hostname=='landerrio.com.br':
   if q.method=='GET':
    file=(ROOT/u.path.lstrip('/')).resolve()
    if file.is_dir(): file=file/'index.html'
    if not file.exists() and not file.suffix: file=file.with_suffix('.html')
    if file.is_relative_to(ROOT) and file.is_file():
     return r.fulfill(body=file.read_bytes(),content_type=mimetypes.guess_type(file.name)[0] or 'application/octet-stream',headers={'Content-Security-Policy':CSP} if file.suffix=='.html' else {})
   if q.method=='POST' and u.path in ('/api/commercial/lead','/radar-performance/','/api/workout/lead','/api/nutrition/lead') and self.queue:
    st,value=self.queue.pop(0)
    self.posts.append(q.post_data)
    self.log['mocked'].append([u.path,st])
    if st==0:return r.abort('failed')
    if isinstance(value,dict):return r.fulfill(status=st,json=value)
    return r.fulfill(status=st,body=value)
  self.log['unexpected'].append([q.method,u.hostname,u.path]);return r.abort()
 def test(self,k,v):
  assert k not in self.log['assertions']
  self.log['assertions'][k]=bool(v)
 def ga(self):return self.page.evaluate("()=>(window.dataLayer||[]).map(i=>Array.from(i))")
 def events(self):
  self.page.wait_for_timeout(120)
  return [[v[1] for v in self.ga() if v[0]=='event'],[v[0] for v in self.ph]]
 def count(self,k):
  return [a.count(k) for a in self.events()]
 def choice(self,v,p=None):
  p=p or self.page
  p.evaluate("()=>LanderMeasurement.showPreferences()")
  p.locator('#lr-privacy [data-choice="'+v+'"]').tap()
 def clean(self):
  self.page.wait_for_timeout(125)
  telemetry=json.dumps([self.ga(),self.ph,self.gtm],default=str)
  storage=self.page.evaluate('()=>JSON.stringify([localStorage,sessionStorage])')
  self.test('no_private_data_in_events_or_storage',not any(v in telemetry+storage for v in [EXAMPLE,NAME,RECEIPT,'privado1234']))
  self.test('no_script_errors_or_unexpected_requests',not self.log['errors'] and not self.log['unexpected'])
  self.log['ga4_events'],self.log['posthog_events']=self.events()
  self.log['gtag_mock_requests']=len(self.gtm)
  self.ctx.close()
def commercial(s):
 p=s.page
 profile=s.log['path'].strip('/')
 p.locator('nav.r2-switch a[href="#solicitacao"]').tap()
 permitted='opt-in' in s.log['scenario']
 f=p.locator('form[data-commercial-request]')
 b=f.locator('button[type=submit]')
 state=f.get_by_role('status')
 name=f.locator('[name=name]');email=f.locator('[name=email]');ack=f.locator('[name=privacy_ack]');fs=f.locator('fieldset')
 def send(st,body):
  s.queue.append((st,body))
  b.tap()
  expect(f).to_have_attribute('aria-busy','false')
  assert not s.queue
 s.test('ready',f.is_visible() and b.is_enabled())
 name.fill(NAME);email.fill('falha');b.tap()
 s.test('invalid_email_no_request',not s.posts and email.evaluate("x=>x.validity.typeMismatch"))
 email.fill(EXAMPLE); b.tap()
 s.test('missing_ack_no_request',not s.posts and ack.evaluate('x=>x.validity.valueMissing'))
 ack.check();f.locator('[name=intent]').select_option('orcamento')
 for key,target in [('invalid_email','email'),('invalid_name','name'),('privacy_required','privacy_ack')]:
  send(400,{'error':key})
  s.test(key, f.locator('[name='+target+']').get_attribute('aria-invalid')=='true' and p.evaluate('()=>document.activeElement.name')==target and b.is_enabled())
  if target=='name':name.fill(NAME)
  elif target=='email':email.fill(EXAMPLE)
  else:ack.uncheck();ack.check()
 send(409,{'ok':False})
 s.test('conflict', 'Nenhum novo registro' in state.inner_text() and not fs.evaluate('x=>x.disabled') and email.is_enabled() and b.is_enabled())
 for st,body,k in [(503,{},'unavailable'),(429,{},'limited'),(0,None,'network_failure'),(200,'not JSON','invalid_json'),(200,{'saved':True,'ok':True,'receipt':'LR-1'},'invalid_receipt'),(200,{'saved':False,'ok':True,'receipt':RECEIPT},'unsaved')]:
  send(st,body)
  s.test(k,'ainda não confirmado' in state.inner_text().lower() and fs.evaluate('x=>x.disabled') and not email.is_enabled() and b.is_enabled() and email.input_value()==EXAMPLE)
 s.test('no_conversion_without_confirmation',s.count('commercial_request_saved')==[0,0])
 send(*ACCEPTED)
 s.test('verified_receipt_shown',RECEIPT in state.inner_text() and not b.is_enabled())
 s.test('retry_payload_identical',len(set(s.posts[4:]))==1)
 o=json.loads(s.posts[-1])
 s.test('payload_and_attribution',o['email']==EXAMPLE and o['name']==NAME and o['profile']==profile and o['privacy_ack'] and o['intent']=='orcamento' and o['origin']==dict(page_path=s.log['path'],entry_path=s.log['path'],**(dict(utm_source='instagram',utm_medium='organic',utm_campaign='lr-123456') if permitted else {})))
 f.evaluate("f=>f.dispatchEvent(new Event('submit',{cancelable:true}))")
 s.test('one_conversion_only_on_consent',s.count('commercial_request_saved')==([1,1] if permitted else [0,0]))
 s.test('request_id_removed',p.evaluate("()=>!Object.keys(sessionStorage).some(k=>k.startsWith('lr_commercial_request_id_'))"))
 if not permitted:s.test('silent_without_consent',not s.gtm and not s.ph and not s.ga())
def radar(s):
 p=s.page;f=p.locator('#radar-form')
 st=f.locator('#radar-status');b=f.locator('button[type=submit]')
 name=f.locator('[name=first_name]');email=f.locator('[name=email]');ack=f.locator('[name=marketing_optin]')
 name.fill(NAME);email.fill(EXAMPLE);b.tap()
 s.test('marketing_ack_required',not s.posts and ack.evaluate('x=>x.validity.valueMissing'))
 ack.check();name.fill('x');b.tap()
 s.test('short_name_rejected',not s.posts and 'dois' in st.inner_text())
 name.fill(NAME)
 f.locator('[name=website]').evaluate("x=>x.value='abc'");b.tap()
 s.test('honeypot',not s.posts);f.locator('[name=website]').evaluate("x=>x.value=''")
 s.queue.append((503,'no'));b.tap();expect(st).to_contain_text('ainda não confirmado')
 s.test('retry_preserves_data',name.input_value()==NAME and email.input_value()==EXAMPLE and ack.is_checked() and b.is_enabled())
 s.queue.append((200,'ok'));b.tap();expect(st).to_contain_text('Interesse registrado')
 s.test('reset_on_success',not name.input_value() and not email.input_value() and not ack.is_checked())
 v=parse_qs(s.posts[-1])
 s.test('forms_payload',v.get('form-name')==['radar_interest_v15'] and v.get('marketing_optin')==['yes'] and v.get('email')==[EXAMPLE])
 s.test('no_telemetry',not s.gtm and not s.ph and not s.ga())
def privacy(s):
 p=s.page
 p.evaluate("()=>document.addEventListener('click',e=>{if(e.target.closest('a[data-wa]'))e.preventDefault()},true)")
 a=p.locator('a[data-wa][data-placement=hero]').first
 s.test('no_implicit_tracking',not s.gtm and not s.ph and not s.ga())
 s.choice('granted')
 a.tap()
 ga,ph=s.events()
 s.test('one_analytics_start',ga.count('page_view')==ph.count('site_visit')==ph.count('$pageview')==len(s.gtm)==1)
 s.test('allowlisted_attribution',all(v.get('source')=='instagram' and v.get('medium')=='organic' and v.get('campaign')=='lr-123456' for event,v in s.ph if event!='$pageview'))
 s.test('clean_native',all(v['$current_url']==BASE+'/' and v['$pathname']=='/' and v.get('$session_id') and not {'source','medium','campaign','contact_reference'}.intersection(v) for event,v in s.ph if event=='$pageview'))
 s.test('ad_storage_off',all(v[2]['ad_storage']==v[2]['ad_user_data']==v[2]['ad_personalization']=='denied' for v in s.ga() if v[0]=='consent'))
 s.test('clean_page_url',all(v[2]['page_location']==BASE+'/' for v in s.ga() if v[0]=='event'))
 s.test('no_pii_auto_enrichment',all(v['$process_person_profile']==False and v['$geoip_disable']==True and v['$ip'] is None for _,v in s.ph))
 getlink=lambda: a.evaluate("el=>new URL(el.href).searchParams.get('text')")
 old=getlink()
 second=s.open('/contato/')
 s.choice('denied',second)
 p.bring_to_front();p.wait_for_function("()=>LanderMeasurement.getConsent()==='denied'")
 s.test('cross_tab_revocation', 'Ref. LR-' in old and 'Ref. LR-' not in getlink() and p.evaluate("()=>!sessionStorage.lr_ph_session_v1&&!sessionStorage.lr_measurement_session_v20&&!sessionStorage.lr_attribution_v20&&!LanderGA4.getStatus().enabled"))
 s.test('buffer_cleared',p.evaluate('()=>!LanderMeasurement.getSnapshot().length'))
 before=s.count('whatsapp_open_click')
 a.tap()
 s.test('stopped_after_cross_tab_revocation',s.count('whatsapp_open_click')==before)
 s.choice('granted')
 s.test('no_replay_on_regrant',s.count('whatsapp_open_click')==before)
 a.tap()
 s.test('ref_replaced_after_regrant', 'Ref. LR-' in getlink() and old!=getlink())
 s.test('one_new_event',s.count('whatsapp_open_click')==[v+1 for v in before])
 p.evaluate("""()=>{localStorage.setItem('lr_measurement_consent_v20','denied');window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))}""")
 s.test('restored_page_revocation','Ref. LR-' not in getlink() and p.evaluate('()=>!LanderGA4.getStatus().enabled'))
def personal(s):
 p=s.page
 p.wait_for_timeout(180)
 s.test('no_telemetry_scripts',p.evaluate('()=>!window.LanderMeasurement&&!window.LanderGA4'))
 s.test('no_telemetry_requests',not s.ph and not s.ga() and not s.gtm)
 s.test('no_index',p.locator('meta[name=robots]').get_attribute('content').startswith('noindex'))
def planner(s):
 p=s.page
 tr=s.log['path']=='/treino/'
 consent='opt-in' in s.log['scenario']
 p.add_style_tag(content='html,body{scroll-behavior:auto!important}*{transition:none!important}')
 L=p.locator
 if tr:
  for field,value in [('idade','30'),('peso','75'),('altura','175')]:
   L('[name='+field+']').fill(value)
  for step in range(5):
   if L('#submit-btn').is_visible():break
   L('#next-btn').tap()
  L('#submit-btn').tap()
 else:
  L('#startBtn').tap()
  L('label').filter(has=L('[name=goal][value=maintain]')).tap()
  L('#field-sex').select_option('male')
  for field,value in [('age','30'),('weight','75'),('height','175')]:
   L('#field-'+field).fill(value)
  for step in range(5):L('#nextBtn').tap()
 prefix='#training-lead-' if tr else '#field-'
 form='#training-lead-form' if tr else '#leadForm'
 action=L(form+' button[type=submit]')
 cta=L('#performance-workout' if tr else '#performance-food')
 msg=L('#lead-feedback' if tr else '#gateError')
 expect(L(form)).to_be_visible()
 L(prefix+'name').fill(NAME);L(prefix+'whatsapp').fill('21999999999');L(prefix+'email').fill(EXAMPLE)
 action.click()
 s.test('required_ack',len(s.posts)==0 and not cta.is_visible())
 L(form+' [name=consent_access]').check()
 for code,resp,case in [(400,{},'invalid_data'),(503,{},'endpoint_unavailable'),(200,{'ok':True,'id':'invalid'},'invalid_id')]:
  s.queue.append((code,resp))
  action.click()
  expect(msg).to_be_visible()
  expect(action).to_be_enabled()
  s.test(case,not cta.is_visible() and L(prefix+'email').input_value()==EXAMPLE and not s.queue)
 ga,ph=s.events()
 s.test('no_early_conversion',not any(k in ga+ph for k in ['generate_lead','utility_result_displayed','utility_registration_confirmed']))
 s.queue.append((200,{'ok':True,'id':'11111111-1111-4111-8111-111111111111'}))
 action.click()
 expect(cta).to_be_visible()
 data=json.loads(s.posts[-1])
 s.test('consent_separation',data['consent_access'] and not data['consent_marketing'])
 s.test('endpoint',all(x[0]==('/api/workout/lead' if tr else '/api/nutrition/lead') for x in s.log['mocked']))
 s.test('payload_contact_only',set(data)<=set(['name','whatsapp','email','consent_access','consent_marketing','source_page','created_at','utm_source','utm_medium','utm_campaign']) and data['name']==NAME and data['email']==EXAMPLE)
 utm={k:v for k,v in data.items() if k.startswith('utm_')}
 s.test('campaign_on_permission_only',utm==({'utm_source':'instagram','utm_medium':'organic','utm_campaign':'lr-123456'} if consent else {}))
 ga,ph=s.events()
 s.test('planner_funnel_ga4',[v for v in ga if v in ['page_view','utility_started','generate_lead','utility_result_displayed']]==(['page_view','utility_started','generate_lead','utility_result_displayed'] if consent else []))
 s.test('planner_funnel_posthog',[v for v in ph if v in ['site_visit','utility_started','utility_registration_confirmed','utility_result_displayed']]==(['site_visit','utility_started','utility_registration_confirmed','utility_result_displayed'] if consent else []))
 s.test('no_contact_reference',all('contact_reference' not in v for _,v in s.ph))
 s.test('no_phone_in_analytics','21999999999' not in json.dumps([s.ga(),s.ph],default=str))
 s.test('safe_posthog_properties',all(set(v)<=set(['$host','$session_id','measurement_version','$current_url','$pathname','distinct_id','$process_person_profile','$geoip_disable','$ip','page','release','source','medium','campaign','content','device','metric','value','rating']) for e,v in s.ph))
 if not consent:s.test('no_measurement_on_denial',not s.ga() and not s.ph and not s.gtm)

def run(s,fn):
 try:fn(s)
 except Exception as e:
  traceback.print_exc()
  s.log['errors'].append(type(e).__name__)
 finally:s.clean()
def finish():
 fail=[(s['scenario'],s['path'],k) for s in R['scenarios'] for k,v in s['assertions'].items() if not v]
 R['total']=sum(len(s['assertions']) for s in R['scenarios']);R['failed']=fail
 OUT.write_text(json.dumps(R,ensure_ascii=False,indent=2)+'\n')
 print(R['total'],'assertions',fail)
 sys.exit(bool(fail))

if __name__=="__main__":
 with sync_playwright() as pw: 
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--disable-dev-shm-usage','--no-sandbox'],proxy={'server':'http://127.0.0.1:1'})
  R['browser']=b.version
  for path in ['/varejo/','/atacado/']:
   for choice,w in [('granted',390),('denied',1280)]:
    run(Scenario(b,'commercial '+('opt-in' if choice=='granted' else 'opt-out'),path,choice,w),commercial)
  run(Scenario(b,'radar','/radar-performance/','granted'),radar)
  run(Scenario(b,'consent','/'),privacy)
  run(Scenario(b,'personal','/meu-treino/','granted'),personal)
  for path in ['/treino/','/dieta/']:
   for choice,w in [('granted',390),('denied',360)]:
    run(Scenario(b,'planner '+('opt-in' if choice=='granted' else 'opt-out'),path,choice,w),planner)
  b.close()
 finish()
