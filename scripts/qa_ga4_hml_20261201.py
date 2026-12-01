"""Chromium measurement contract, synthetic documents and network stubs only."""
from pathlib import Path
from hashlib import sha256
from urllib.parse import urlsplit
import json
from playwright.sync_api import sync_playwright

ASSETS=Path(__file__).resolve().parents[1]/"site/assets"
FILES={
 "ga4-intent.js":"c1040793c1b100753bf369afcfee864f94676d1a266499aeae5408566ce353e1",
 "measurement-v23-2.js":"1b50862e214c5e2ac1020de4ccdf79da9a96139507bb20dc7046a28cd1ea5cb8",
 "ga4-config.js":"29fb60600985b2e3bc710780df2e53a594beb7f64f4cb71e7ad1e41962113e1b"}
for file,expected in FILES.items():
 assert sha256((ASSETS/file).read_bytes()).hexdigest()==expected,file
HOST="https://landerrio.com.br"
GOOGLE="https://www.google.com.br/search?q=SYNTHETIC_PRIVATE"
KEY="lr_measurement_consent_v20"
HTML='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Synthetic QA</title></head><body><main>QA fixture</main><footer><a href="#" data-privacy-open>Privacy</a></footer>'+''.join('<script src="/assets/'+f+'"></script>' for f in ['measurement-v23-2.js','ga4-config.js','ga4-intent.js'])+'</body></html>'

def evaluate(page):
 return json.loads(page.evaluate("JSON.stringify(Array.from(window.dataLayer||[], x=>Array.from(x)))"))
def events(page,name):
 return [x[2] for x in evaluate(page) if x[0]=="event" and x[1]==name]
def config(page):
 return [x[2] for x in evaluate(page) if x[0]=="config"]
def one(page,ref):
 assert len(config(page))==1
 assert len(events(page,"page_view"))==1
 assert config(page)[0]["page_referrer"]==ref
 assert events(page,"page_view")[0]["page_referrer"]==ref
 assert "SYNTHETIC_PRIVATE" not in json.dumps(evaluate(page))
 assert not config(page)[0]["send_page_view"]
 assert not config(page)[0]["allow_google_signals"]
 assert not config(page)[0]["allow_ad_personalization_signals"]
def run(browser,device,case,fn,path="/",ref=GOOGLE,consent="granted",host=HOST,duplicate=False):
 options={"viewport":{"width":390,"height":844},"is_mobile":True,"has_touch":True} if device=="mobile" else {"viewport":{"width":1440,"height":900}}
 ctx=browser.new_context(service_workers="block",**options)
 if consent is not None:ctx.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(consent)+")")
 blocked=[]; intercepted=[]; errors=[]
 def route(r):
  u=urlsplit(r.request.url)
  if u.hostname in ("landerrio.com.br","qa-preview.invalid"):
   if u.path.startswith("/assets/") and u.path.rsplit("/",1)[-1] in FILES:
    return r.fulfill(status=200,content_type="application/javascript",body=(ASSETS/u.path.rsplit("/",1)[-1]).read_text())
   if r.request.resource_type=="document":
    body=HTML.replace("</head>","<script>window.gtag=function(){};</script></head>") if duplicate else HTML
    return r.fulfill(status=200,content_type="text/html",body=body)
   if u.path=="/favicon.ico":return r.fulfill(status=204)
  if u.hostname=="www.googletagmanager.com":
   intercepted.append("google_stub");return r.fulfill(status=200,content_type="application/javascript",body="/* synthetic stub */")
  if u.hostname=="us.i.posthog.com":
   intercepted.append("posthog_stub");return r.fulfill(status=200,content_type="application/json",body="{}",headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"POST, OPTIONS"})
  blocked.append(u.hostname);return r.abort()
 ctx.route("**/*",route)
 page=ctx.new_page();page.on("pageerror",lambda error:errors.append(str(error)))
 try:
  page.goto(host+path,referer=ref,wait_until="load");page.wait_for_timeout(100)
  fn(page,intercepted)
  page.wait_for_timeout(100)
  assert not errors,errors
  assert not blocked,blocked
  print(json.dumps({"device":device,"case":case,"status":"PASS","stubbed_requests":intercepted}),flush=True)
 finally:ctx.close()

def campaign(p,c):
 one(p,"");assert config(p)[0]["campaign_source"]=="instagram";assert config(p)[0]["campaign_medium"]=="social"
def blocked(p,c):
 assert not config(p) and not events(p,"page_view") and not c
def consent(p,c):
 blocked(p,c);p.locator('[data-choice=granted]').click();one(p,"https://www.google.com.br/")
 p.locator('[data-privacy-open]').click();p.locator('[data-choice=denied]').click()
 assert p.evaluate("window['ga-disable-G-C3HWDYKEJK']") is True
 assert not p.evaluate("LanderMeasurement.push('cta_interaction',{action:'tools-nav'})")
 p.locator('[data-privacy-open]').click();p.locator('[data-choice=granted]').click();one(p,"https://www.google.com.br/")
def registration(p,c):
 assert not p.evaluate("LanderMeasurement.push('utility_registration_confirmed')")
 assert not p.evaluate("LanderMeasurement.push('utility_registration_confirmed',{backend_confirmed:false})")
 assert not events(p,"generate_lead")
 p.evaluate("dispatchEvent(new CustomEvent('lander:registration-confirmed',{detail:{backend_confirmed:true}}));dispatchEvent(new CustomEvent('lander:registration-confirmed',{detail:{backend_confirmed:true}}))")
 assert len(events(p,"generate_lead"))==1 and events(p,"generate_lead")[0]["lead_type"]=="utility_registration"
 p.locator('[data-privacy-open]').click();p.locator('[data-choice=denied]').click();p.locator('[data-privacy-open]').click();p.locator('[data-choice=granted]').click()
 p.evaluate("dispatchEvent(new CustomEvent('lander:registration-confirmed',{detail:{backend_confirmed:true}}))")
 assert len(events(p,"generate_lead"))==1
def outside(p,c):
 assert not p.evaluate("LanderMeasurement.push('utility_registration_confirmed',{backend_confirmed:true})") and not events(p,"generate_lead")
def duplicate(p,c):
 assert not config(p) and not events(p,"page_view") and "google_stub" not in c
def click(p,c):
 assert p.evaluate("LanderMeasurement.push('whatsapp_open_click',{action:'whatsapp',email:'SYNTHETIC_PRIVATE'})")
 assert len(events(p,"whatsapp_open_click"))==1 and not events(p,"generate_lead") and "SYNTHETIC_PRIVATE" not in json.dumps(evaluate(p))

with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True)
 for device in ("desktop","mobile"):
  run(browser,device,"organic",lambda p,c:one(p,"https://www.google.com.br/"))
  run(browser,device,"campaign",campaign,path="/?utm_source=ig&utm_medium=social&utm_campaign=lr-261201&private=SYNTHETIC_PRIVATE")
  run(browser,device,"paid_click",lambda p,c:one(p,""),path="/?gclid=SYNTHETIC_PRIVATE")
  run(browser,device,"lookalike",lambda p,c:one(p,""),ref="https://www.google.com.br.example.invalid/")
  run(browser,device,"denied",blocked,consent="denied")
  run(browser,device,"consent_revocation",consent,consent=None)
  run(browser,device,"excluded",blocked,path="/enciclopedia/")
  run(browser,device,"preview",blocked,host="https://qa-preview.invalid")
  run(browser,device,"registration",registration,path="/treino/")
  run(browser,device,"registration_outside_tool",outside)
  run(browser,device,"existing_tag",duplicate,duplicate=True)
  run(browser,device,"click_not_lead",click,ref=None)
 browser.close()
print("PASS 24/24 browser cases; all requests stubbed; no actual collection or deployment.")
