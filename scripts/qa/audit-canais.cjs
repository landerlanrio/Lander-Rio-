'use strict';
// Isolated checks. All navigation, tags and event transports stay inside the fixture.
const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const fs=require('node:fs'),path=require('node:path');
const site=path.resolve(__dirname,'../../site');
const host='https://landerrio.com.br';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try {
  const ctx=await browser.newContext({isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
  const events=[];
  await ctx.route('**/*',r=>{
   const q=r.request(),u=new URL(q.url());
   if(u.hostname==='us.i.posthog.com' && q.method()==='POST'){
    events.push(q.postDataJSON());
    return r.fulfill({json:{},headers:{'Access-Control-Allow-Origin':host}});
   }
   if(u.hostname==='www.googletagmanager.com')return r.fulfill({contentType:'text/javascript',body:''});
   if(u.origin!==host||q.method()!=='GET')return r.abort();
   const p=path.join(site,u.pathname)+(u.pathname.endsWith('/')?'index.html':'');
   return p.startsWith(site+path.sep)&&fs.existsSync(p)?r.fulfill({path:p}):r.abort();
  });
  const page=await ctx.newPage();
  page.setDefaultTimeout(6500);
  for(const [width,height] of [[320,568],[360,640],[375,667],[390,844],[430,932],[768,1024],[1280,720],[1440,900]]){
   await page.setViewportSize({width,height});
   await page.goto(host+'/');
   await page.evaluate(()=>document.fonts.ready);
   const hit=await page.evaluate(()=>[...document.querySelectorAll('.origem-canais a,.origem-wa,.origem-rodape a,.origem-rodape button')].map(a=>{
    const r=a.getBoundingClientRect();return r.height>=44 && r.bottom<=innerHeight && a.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
   }));
   assert.deepEqual(hit,Array(6).fill(true),width+'px controls');
   assert.equal(await page.locator('#lr-privacy').isVisible(),true);
   await page.locator('[data-foto="1"]').tap();
   assert.equal(await page.locator('.origem-cenas').getAttribute('data-view'),'1');
  }
  assert.equal(events.length,0);
  await page.goto(host+'/?utm_source=ig&utm_medium=social&utm_content=link_in_bio');
  await page.locator('[data-choice=granted]').click();
  await page.waitForFunction(()=>window.LanderMeasurement.getSnapshot().some(v=>v.source==='instagram'&&v.content==='bio'));
  await page.goto(host+'/',{referer:'https://www.google.com.br/search?q=sentinel'});
  await page.waitForFunction(()=>window.LanderMeasurement.getSnapshot()[0]?.entry_channel==='google');
  const clean=await page.evaluate(()=>[sessionStorage.getItem('lr_attribution_v20'),sessionStorage.getItem('lr_commercial_origin_v1'),JSON.stringify(window.dataLayer)]);
  assert.doesNotMatch(JSON.stringify(clean),/sentinel|instagram|link_in_bio|utm_source/);
  await page.goto(host+'/contato/',{referer:'https://l.instagram.com/?id=sentinel'});
  const wa=page.locator('a[data-wa]:visible').first();
  await wa.evaluate(a=>a.addEventListener('click',e=>e.preventDefault(),{once:true}));
  // A requisição pode ser emitida antes de a rota local registrar o evento.
  // Aguarde a resposta simulada da rota para verificar a contagem.
  const sent=page.waitForResponse(res=>{
   const r=res.request();
   return new URL(r.url()).hostname==='us.i.posthog.com'&&r.method()==='POST'&&r.postDataJSON().event==='whatsapp_open_click';
  });
  await wa.click();
  assert.equal((await sent).status(),200);
  assert.equal(events.filter(e=>e.event==='whatsapp_open_click').length,1);
  assert.deepEqual(events.filter(e=>e.event==='site_visit').map(e=>e.properties.entry_channel),[undefined,'google','instagram']);
  assert.doesNotMatch(JSON.stringify(events),/sentinel|link_in_bio|search[?]/);
  await page.evaluate(()=>window.LanderMeasurement.showPreferences());
  await page.locator('[data-choice=denied]').click();
  assert.equal(await page.evaluate(()=>window.LanderMeasurement.isEnabled()),false);
  assert.doesNotMatch(await wa.getAttribute('href'),/LR-/);
  console.log('PASS: 48 hit targets, 8 gallery taps, 3 visits, 1 intercepted contact, revoked permission.');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
