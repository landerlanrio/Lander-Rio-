'use strict';
// Real HTML, local browser only. The router fulfills known files and test fixtures,
// blocks other origins (including analytics SDKs) and cannot forward a request.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const host='https://landerrio.com.br';
const site=path.resolve(__dirname,'../site');
const consent='lr_measurement_consent_v20';
const requestOrigin='lr_commercial_origin_v1';
if(process.env.LR_PH_BROWSER_QA==='1'||(process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_JOB==='isolated-commercial-review')){
 const engine=process.env.LR_CONSENT_ENGINE||'chromium';
 assert.ok(['chromium','firefox','webkit'].includes(engine));
 test('privacy and consent on the actual site in '+engine,{timeout:110000},async t=>{
  const executablePath=process.env.LR_CONSENT_EXECUTABLE||(engine==='chromium'?process.env.CHROMIUM:undefined);
  const browser=await require('playwright')[engine].launch({executablePath,headless:true});
  t.after(()=>browser.close());
  async function visit(url,initial='granted',duplicate=false){
   const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:375,height:810}});
   const leads=[],errors=[];
   await ctx.route('**/*',route=>{
    const request=route.request(),u=new URL(request.url());
    if(u.origin!==host)return route.abort();
    if(request.method()==='POST'&&u.pathname==='/api/commercial/lead'){
     leads.push(request.postDataJSON());
     return route.fulfill({status:leads.length<2?200:201,json:leads.length<2?{ok:true,saved:false}:{ok:true,saved:true,duplicate:false,receipt:'LR-'+'A'.repeat(32)}});
    }
    if(request.method()==='POST'&&['/api/nutrition/lead','/api/workout/lead'].includes(u.pathname)){
     leads.push(request.postDataJSON());
     const id='88888888-8888-4888-8888-888888888888';
     return route.fulfill({json:leads.length<2?{ok:true}:{ok:true,id,duplicate}});
    }
    if(request.method()!=='GET')return route.abort();
    const pathname=u.pathname==='/privacidade'?'/privacidade.html':u.pathname.replace(/\/$/,'/index.html');
    const file=path.resolve(site,'.'+pathname);
    if(file.startsWith(site+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
    return route.abort();
   });
   const page=await ctx.newPage();
   page.setDefaultTimeout(9000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({consent,initial})=>{
    if(!localStorage.getItem(consent)&&initial)localStorage.setItem(consent,initial);
    window.posts=[];
    window.print=()=>{};
    if(location.pathname==='/dieta/'){
     const example={goal:'gain',age:'34',sex:'male',height:'186',weight:'85',bodyFat:'',steps:'7-10k',
      trainingsPerWeek:'5',modality:'weights',trainingDuration:'60',intensity:'moderate',job:'seated',
      mealsPerDay:'5',trainingTime:'morning',dietType:'omnivore',budget:'normal',cookTime:'medium',hunger:'medium',dislikes:[]};
     localStorage.setItem('lr_nutrition_profile',JSON.stringify(example));
    }
    const original=window.fetch.bind(window);
    window.fetch=async (url,opts)=>{
     if(url!=='https://us.i.posthog.com/i/v0/e/')return original(url,opts);
     window.posts.push(JSON.parse(opts.body));
     return new Response('{}');
    };
    document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true);
   },{consent,initial});
   await page.goto(host+url);
   const state=()=>page.evaluate(()=>({posts:window.posts.map(p=>({event:p.event,...p.properties})),
     ga:(window.dataLayer||[]).filter(a=>a[0]==='event').map(a=>({event:a[1],...a[2]}))}));
   const finish=async()=>{await ctx.close();assert.deepEqual(errors,[])};
   return {state,page,leads,finish};
  }
  await t.test('revocation on the policy page strips commercial campaign even on regrant',async()=>{
   const {page,finish}=await visit('/contato/?utm_source=ig&utm_medium=social&utm_campaign=lr-261214');
   const read=()=>page.evaluate(key=>JSON.parse(sessionStorage.getItem(key)),requestOrigin);
   assert.equal((await read()).utm_source,'instagram');
   await page.goto(host+'/privacidade');
   const choose=async value=>{
    await page.locator('[data-privacy-open]').first().evaluate(a=>a.click());
    await page.locator('[data-choice="'+value+'"]').click();
   };
   await choose('denied');
   assert.doesNotMatch(JSON.stringify(await read()),/utm_|instagram|lr-261214/);
   await choose('granted');
   await page.goto(host+'/varejo/');
   assert.deepEqual(await read(),{entry_path:'/contato/',page_path:'/varejo/'});
   await finish();
  });
  for(const [url,action] of [
   ['/conteudos/','download-diario-de-treino-csv'],
   ['/conteudos/','download-lista-de-compras-semanal-pdf'],
   ['/conteudos/planejar-compras-refeicoes-semana/','download-lista-de-compras-semanal-pdf'],
   ['/conteudos/descanso-entre-series-hipertrofia/','tool-training'],
   ['/conteudos/rir-o-que-significa/','tool-training'],
   ['/ferramentas/','open-training-sheet'],
   ['/ferramentas/ficha-de-treino-pdf/','download-training-sheet'],
   ['/ferramentas/ficha-de-treino-pdf/','print-training-sheet']
  ]){
   await t.test('one '+action+' CTA per service on '+url,async()=>{
    const {page,state,finish}=await visit(url);
    await page.locator('[data-cta="'+action+'"]').first().evaluate(a=>a.click());
    for(const rows of Object.values(await state())){
     assert.deepEqual(rows.filter(x=>x.event==='cta_interaction').map(x=>x.action),[action]);
     assert.ok(!rows.some(x=>x.event==='generate_lead'));
    }
    if(url.endsWith('/ficha-de-treino-pdf/')){
     assert.ok(!(await state()).posts.some(x=>x.contact_reference));
     assert.equal(await page.evaluate(()=>window.LanderMeasurement.push('utility_registration_confirmed',{backend_confirmed:true})),false);
    }
    await finish();
   });
  }
  for(const training of [true,false])for(const duplicate of [false,true]){
   const url=training?'/treino/':'/dieta/';
   await t.test('access requires valid receipt on '+url+' duplicate='+duplicate,async()=>{
    const {page,state,finish,leads}=await visit(url+'?utm_source=ig&utm_medium=social','granted',duplicate);
    if(training){
     for(const [name,value] of Object.entries({idade:'34',peso:'85',altura:'186'}))await page.fill('[name='+name+']',value);
     for(let i=0;i<7&&await page.isVisible('#next-btn');i++)await page.locator('#next-btn').click();
     await page.click('#submit-btn');
    }else{
     await page.click('#startBtn');
     for(let i=0;i<14&&await page.isVisible('#nextBtn');i++)await page.click('#nextBtn');
    }
    const form=page.locator(training?'#training-lead-form':'#leadForm');
    await form.locator('[name=name]').fill('private-canary');
    await form.locator('[name=email]').fill('private-canary@example.invalid');
    await form.locator('[name=whatsapp]').fill('21999990000');
    await form.locator('[name=consent_access]').check();
    const send=async()=>{
     await form.locator('[type=submit]').click();
     await page.waitForSelector('form[aria-busy=true]',{state:'detached'});
    };
    await send();
    for(const rows of Object.values(await state())){
     assert.equal(rows.filter(x=>x.event==='utility_started').length,1);
     assert.ok(!rows.some(x=>['generate_lead','utility_registration_confirmed','utility_result_displayed'].includes(x.event)));
    }
    await send();
    assert.equal(leads.length,2);
    assert.equal(leads[1].utm_source,'instagram');
    assert.equal(leads[1].consent_marketing,false);
    const events=await state();
    assert.equal(events.ga.filter(x=>x.event==='generate_lead'&&x.lead_type==='utility_registration').length,duplicate?0:1);
    assert.equal(events.posts.filter(x=>x.event==='utility_registration_confirmed').length,duplicate?0:1);
    for(const rows of Object.values(events)){
     assert.equal(rows.filter(x=>x.event==='utility_result_displayed').length,1);
     assert.doesNotMatch(JSON.stringify(rows),/private-canary|21999990000|88888888-|contact_reference|example\.invalid|hipertrofia|omnivore/);
    }
    await finish();
   });
  }
  await t.test('WhatsApp opt-in, revocation and reference cleanup without opening a conversation',async()=>{
   const {page,state,finish}=await visit('/atacado/',null);
   const button=page.locator('a[data-wa][data-placement=hero]').first();
   const message=()=>button.evaluate(a=>new URL(a.href).searchParams.get('text'));
   await button.evaluate(a=>a.click());
   assert.deepEqual(await state(),{ga:[],posts:[]});
   assert.doesNotMatch(await message(),/Ref\. LR-/);
   await page.locator('[data-choice=granted]').click();
   await button.evaluate(a=>a.click());
   assert.match(await message(),/Ref\. LR-[A-Z0-9]{12}$/);
   for(const rows of Object.values(await state())){
    assert.equal(rows.filter(x=>x.event==='whatsapp_open_click').length,1);
    assert.equal(rows.filter(x=>x.event==='cta_interaction'&&x.action==='whatsapp').length,1);
    assert.ok(!rows.some(x=>x.event==='generate_lead'));
   }
   await page.evaluate(()=>window.LanderMeasurement.showPreferences());
   await page.locator('[data-choice=denied]').click();
   assert.doesNotMatch(await message(),/Ref\. LR-/);
   const before=await state();
   await button.evaluate(a=>a.click());
   assert.deepEqual(await state(),before);
   await finish();
  });
  await t.test('commercial receipt only after confirmation and no customer fields in analytics',async()=>{
   const {page,state,finish,leads}=await visit('/varejo/?utm_source=ig&utm_medium=social&test=private-canary#solicitacao');
   await page.fill('#request-email','private-canary@example.invalid');
   await page.fill('#request-name','private-canary');
   await page.check('[name=privacy_ack]');
   const send=async()=>{
    await page.locator('[data-commercial-request] [type=submit]').click();
    await page.waitForSelector('[data-commercial-request][aria-busy=false]',{state:'attached'});
   };
   await send();
   for(const rows of Object.values(await state()))assert.ok(!rows.some(x=>x.event==='commercial_request_saved'));
   await send();
   assert.equal(leads.length,2);
   assert.equal(leads[0].request_id,leads[1].request_id);
   assert.equal(leads[0].origin.utm_source,'instagram');
   for(const rows of Object.values(await state())){
    assert.equal(rows.filter(x=>x.event==='commercial_request_saved').length,1);
    assert.ok(!rows.some(x=>x.event==='generate_lead'));
    assert.doesNotMatch(JSON.stringify(rows),/private-canary|LR-A{32}|example\.invalid/);
   }
   await finish();
  });
 });
}
