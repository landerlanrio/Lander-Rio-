'use strict';
// node --test tests/measurement.test.cjs (Playwright de scripts/commercial-homologation-tools).
// Nenhum pedido é encaminhado. O nome canônico existe apenas no roteador do navegador.
// Por padrão verificamos a fila da tag e os POSTs PostHog. LR_QA_GTAG_FILE permite
// fornecer uma cópia revisada de gtag.js e inspecionar também os hits gerados localmente.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {setTimeout: delay} = require('node:timers/promises');
const playwright = require('playwright');

const root = path.resolve(__dirname,'../site');
const origin = 'https://landerrio.com.br';
const stream = 'G-C3HWDYKEJK';
const consent = 'lr_measurement_consent_v20';
const csp = fs.readFileSync(path.join(root,'_headers'),'utf8')
  .match(/^\s*Content-Security-Policy:\s*(.+)$/mi)[1];
const campaign = '?utm_source=ig&utm_medium=social&utm_campaign=lr-261222&utm_content=link_in_bio&pii=qa-canary#qa-fragment';
const milestones = ['site_visit','$pageview','page_view','utility_started','utility_result_displayed',
  'utility_registration_confirmed','cta_interaction','whatsapp_open_click','generate_lead'];
const phViews = ['site_visit','$pageview'];
const actions = ['cta_interaction','whatsapp_open_click'];
const gaViews = ['page_view'];

async function until(check, label) {
  for(let i=0;i<250;i++) {
    if(await check())return;
    await delay(40);
  }
  assert.fail(label);
}

async function isolated(t,browser,device,{initial,block,slowTag,tag}={}) {
  const ctx = await browser.newContext({...device,serviceWorkers:'block'});
  const posts=[], tags=[], links=[], hits=[], errors=[];
  let resume;
  const gate = new Promise(resolve=>{resume=resolve;});
  t.after(async()=>{
    resume();
    await ctx.close();
    assert.deepEqual(errors,[]);
  });
  await ctx.routeWebSocket('**/*',ws=>ws.close());
  await ctx.route('**/*',async route=>{
    const req=route.request(), u=new URL(req.url());
    const host=u.origin, file=u.pathname;
    if(host===origin && req.method()==='GET'){
      if(block==='config' && file==='/assets/ga4-config.js' && !u.searchParams.has('late'))return route.abort();
      if(block==='firstParty' && /\/measurement-v23-2\.js$/.test(file))return route.abort('blockedbyclient');
      const local=path.resolve(root,'.'+decodeURIComponent(file).replace(/\/$/,'/index.html'));
      if(local.startsWith(root+path.sep)&&fs.existsSync(local)&&fs.statSync(local).isFile()){
        return route.fulfill({path:local,headers:{'Content-Security-Policy':csp}});
      }
    }
    if(host==='https://www.googletagmanager.com' && file==='/gtag/js'){
      tags.push(u.searchParams.get('id'));
      if(req.headers().referer) errors.push('Referer enviado ao carregar gtag');
      if(block==='ga' || block==='offline')return route.abort('blockedbyclient');
      if(slowTag)await gate;
      return route.fulfill({contentType:'application/javascript',body:tag||'window.localTagLoaded=true;'});
    }
    const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'POST, GET, OPTIONS',
      'access-control-allow-headers':'content-type'};
    if(host==='https://us.i.posthog.com' && file==='/i/v0/e/'){
      if(req.method()==='OPTIONS')return route.fulfill({headers,status:204});
      if(req.method()!=='POST')errors.push('Método PostHog inesperado');
      if(req.headers().referer || req.headers().cookie)errors.push('Cookie ou Referer enviado ao PostHog');
      const {event,properties}=req.postDataJSON();
      posts.push({event,...properties});
      if(block==='ph' || block==='offline')return route.abort('internetdisconnected');
      return route.fulfill({headers,json:{status:1}});
    }
    if(host==='https://wa.me' && req.isNavigationRequest()){
      links.push(/^\/\d{10,15}$/.test(file)&&!!u.searchParams.get('text'));
      return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Local</title>'});
    }
    if(/\.google-analytics\.com$/.test(u.hostname) && file.endsWith('/collect')){
      if(req.method()!=='OPTIONS'){
        // gtag pode agrupar vários eventos no corpo de um POST.
        for(const line of (req.postData()||'').split('\n')){
          const params=new URLSearchParams(u.search+'&'+line);
          if(params.has('en'))hits.push(Object.fromEntries(params));
        }
      }
      return route.fulfill({status:204,headers});
    }
    if(req.method()==='POST'||req.resourceType()==='script')errors.push('Pedido inesperado '+req.method()+' '+u.host);
    return route.abort();
  });
  await ctx.addInitScript(({consent,initial})=>{
    if(initial&&!localStorage.getItem(consent))localStorage.setItem(consent,initial);
    addEventListener('unhandledrejection',()=>{window.qaRejection=true;});
  },{consent,initial});
  const page=await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.name+': '+e.message.slice(0,150)));
  const open=async url=>{
    const response=await page.goto(origin+url,{waitUntil:'domcontentloaded'});
    assert.equal(response.status(),200);
  };
  const choose=async value=>{
    if(!await page.locator('#lr-privacy').count())await page.evaluate(()=>window.LanderMeasurement.showPreferences());
    await page.locator('[data-choice="'+value+'"]').click();
  };
  const click=async()=>{
    const count=links.length;
    const contact=page.locator('a[data-wa][data-placement=hero]').first();
    if(device.hasTouch)await contact.tap();
    else await contact.click();
    await until(()=>links.length>count,'O navegador não seguiu o link de contato');
    assert.equal(links[count],true);
  };
  const ga=()=>page.evaluate(()=>(window.dataLayer||[]).filter(x=>x[0]==='event').map(x=>({event:x[1],...x[2]})));
  const events=rows=>rows.map(x=>x.event).filter(x=>milestones.includes(x)).sort();
  const verify=async(expectedPh,expectedGa)=>{
    if(expectedPh.length)await until(()=>events(posts).length>=expectedPh.length,'Faltou POST do PostHog');
    await delay(160); // deixar drenar a fila local de pedidos e detectar duplicatas
    const rows=await ga();
    assert.deepEqual(events(posts),[...expectedPh].sort(),'eventos PostHog');
    assert.deepEqual(events(rows),[...expectedGa].sort(),'fila GA4 do documento');
    for(const row of rows)assert.equal(row.send_to,stream);
    assert.equal(await page.evaluate(()=>!!window.qaRejection),false);
    const commands=await page.evaluate(()=>(window.dataLayer||[]).map(x=>Array.from(x)));
    assert.ok(!/qa-canary|qa-fragment|qa-calculator|example\.invalid/i.test(JSON.stringify([commands,posts,hits])),
      'Dado livre ou sensível detectado na mensuração');
    return rows;
  };
  return {page,open,choose,click,verify,posts,tags,hits,resume};
}

const profiles={
  chromium:playwright.devices['Pixel 7'],
  webkit:playwright.devices['iPhone 13 Mini'],
  firefox:{viewport:{width:360,height:800},hasTouch:true}
};
const desktop={viewport:{width:1440,height:900}};
for(const engine of process.env.LR_QA_ENGINE?[process.env.LR_QA_ENGINE]:Object.keys(profiles)){
  assert.ok(profiles[engine]);
  test('Mensuração isolada · '+engine,{timeout:180000},async t=>{
    const browser=await playwright[engine].launch({
      proxy:{server:'http://127.0.0.1:1'}, // impede saída mesmo se a interceptação falhar
      executablePath:engine==='chromium'?process.env.CHROMIUM:undefined
    });
    t.after(()=>browser.close());
    const mobile=profiles[engine];
    t.diagnostic('Playwright '+browser.version()+' · viewport '+mobile.viewport.width+'×'+mobile.viewport.height+' e 1440×900');

    await t.test('recusa, aceite, campanha, revogação e reaceite no celular',async t=>{
      const {open,choose,click,page,posts,tags,verify}=await isolated(t,browser,mobile);
      await open('/atacado/'+campaign);
      await verify([],[]);
      await choose('denied');
      await click();
      await verify([],[]);
      assert.deepEqual(tags,[]);
      await choose('granted');
      await page.waitForFunction(()=>window.localTagLoaded);
      await click();
      const ph=[...phViews,...actions], ga=[...gaViews,...actions];
      const rows=await verify(ph,ga);
      const configs=await page.evaluate(()=>window.dataLayer.filter(x=>x[0]==='config').map(x=>x[2]));
      assert.equal(configs.length,1);
      const config=configs[0];
      assert.equal(config.send_page_view,false);
      const visit=posts.find(x=>x.event==='site_visit');
      for(const [key,field,value] of [['source','source','instagram'],['medium','medium','social'],
        ['campaign','name','lr-261222'],['content','content','bio']]){
        assert.equal(config['campaign_'+field],value);
        assert.equal(visit[key],value);
      }
      assert.equal(posts.find(x=>x.event==='$pageview').$current_url,origin+'/atacado/');
      assert.ok(rows.every(x=>x.page_location===origin+'/atacado/'));
      for(const list of [posts,rows]){
        assert.equal(list.find(x=>x.event==='whatsapp_open_click').contact_path,'direct');
        assert.equal(list.find(x=>x.event==='cta_interaction').action,'whatsapp');
      }
      await page.evaluate(()=>{
        document.cookie='_ga=qa; Path=/; Secure';
        document.cookie='_ga_C3HWDYKEJK=qa; Domain=landerrio.com.br; Path=/; Secure';
      });
      assert.ok(await page.evaluate(()=>/_ga=/.test(document.cookie)));
      await choose('denied');
      assert.equal(await page.evaluate(()=>/_ga(?:_|=)/.test(document.cookie)),false,'Cookie GA persistiu após revogação');
      await click();
      await verify(ph,ga);
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('lr_ph_session_v1')),null);
      assert.equal(await page.evaluate(()=>window.LanderGA4.getStatus().consent),'denied');
      await choose('granted');
      await verify(ph,ga);
      assert.deepEqual(tags,[stream]);
    });

    await t.test('ferramenta, confirmação local, deduplicação e navegação até o contato',async t=>{
      const {open,click,page,posts,verify}=await isolated(t,browser,desktop,{initial:'granted'});
      await open('/treino/');
      await page.fill('[name=idade]','34');
      await page.locator('[name=peso]').focus();
      await page.evaluate(()=>{
        const emit=(name,detail)=>dispatchEvent(new CustomEvent('lander:'+name,{detail}));
        emit('utility-started',{input:'qa-calculator'});
        emit('registration-confirmed',{backend_confirmed:false});
        emit('registration-confirmed',{backend_confirmed:true,duplicate:true});
        emit('measurement',{event:'utility_registration_confirmed',page:'training'});
      });
      await verify([...phViews,'utility_started'],[...gaViews,'utility_started']);
      // A integração real do formulário com recibos simulados está em scripts/consent-flow.test.cjs.
      await page.evaluate(()=>{
        for(let i=0;i<2;i++)for(const name of ['registration-confirmed','utility-result']){
          dispatchEvent(new CustomEvent('lander:'+name,{detail:{backend_confirmed:true,email:'qa-calculator@example.invalid'}}));
        }
      });
      const common=['utility_started','utility_result_displayed'];
      const ph=[...phViews,...common,'utility_registration_confirmed'];
      const ga=await verify(ph,[...gaViews,...common,'generate_lead']);
      assert.equal(ga.find(x=>x.event==='generate_lead').lead_type,'utility_registration');
      await open('/contato/');
      await click();
      const rows=await verify([...ph,...phViews,...actions],[...gaViews,...actions]);
      for(const group of [rows,posts])assert.equal(group.find(x=>x.event==='whatsapp_open_click').contact_path,'after_utility');
      assert.equal(new Set(posts.map(x=>x.$session_id)).size,1);
    });

    await t.test('sem armazenamento de sessão, o contato tem origem desconhecida',async t=>{
      const {page,open,click,posts,verify}=await isolated(t,browser,desktop,{initial:'granted'});
      await page.addInitScript(()=>{
        const save=Storage.prototype.setItem;
        Storage.prototype.setItem=function(key,value){
          if(this===sessionStorage)throw new DOMException('QuotaExceededError');
          return save.call(this,key,value);
        };
      });
      await open('/contato/');
      await click();
      const rows=await verify([...phViews,...actions],[...gaViews,...actions]);
      for(const group of [rows,posts])assert.equal(group.find(x=>x.event==='whatsapp_open_click').contact_path,'unknown');
    });

    await t.test('páginas excluídas com consentimento persistido',async t=>{
      const {open,tags,posts,verify}=await isolated(t,browser,mobile,{initial:'granted'});
      for(const route of ['/marcas/','/enciclopedia/substancias/tirzepatida/','/meu-treino/','/conteudos/peptideos-o-que-sao/']){
        await open(route+campaign);
        await verify([],[]);
        assert.equal(posts.length,0);
        assert.equal(tags.length,0);
      }
    });

    await t.test('tag lenta, interação antes do carregamento e reinclusão dos scripts',async t=>{
      const {open,page,tags,click,resume,verify}=await isolated(t,browser,mobile,{initial:'granted',slowTag:true});
      await open('/');
      await until(()=>tags.length===1,'tag não solicitada');
      await click();
      for(const script of ['measurement-v23-2','ga4-intent','commerce-v21']){
        await page.addScriptTag({url:origin+'/assets/'+script+'.js'});
      }
      resume();
      await page.waitForFunction(()=>window.localTagLoaded);
      await verify([...phViews,...actions],[...gaViews,...actions]);
      assert.deepEqual(tags,[stream]);
    });

    await t.test('configuração atrasada recupera a visita e a interação uma vez',async t=>{
      const {open,page,click,tags,verify}=await isolated(t,browser,desktop,{initial:'granted',block:'config'});
      await open('/atacado/');
      await click();
      await verify([...phViews,...actions],[]);
      assert.deepEqual(tags,[]);
      for(let i=0;i<2;i++)await page.addScriptTag({url:origin+'/assets/ga4-config.js?late='+i});
      await verify([...phViews,...actions],[...gaViews,...actions]);
      await page.waitForFunction(()=>window.localTagLoaded);
      assert.deepEqual(tags,[stream]);
    });

    await t.test('revogação antes da carga descarta a fila de eventos do Google',async t=>{
      const {open,page,click,choose,verify,resume}=await isolated(t,browser,desktop,{initial:'granted',slowTag:true});
      await open('/atacado/');
      await click();
      await verify([...phViews,...actions],[...gaViews,...actions]);
      await choose('denied');
      resume();
      await page.waitForFunction(()=>window.localTagLoaded);
      await choose('granted');
      await verify([...phViews,...actions],[]);
    });

    for(const revoke of [false,true]){
      await t.test('reconexão '+(revoke?'com revogação':'sem repetição'),async t=>{
        const {open,page,tags,choose,verify}=await isolated(t,browser,desktop);
        await open('/atacado/');
        await page.context().setOffline(true);
        await page.waitForFunction(()=>!navigator.onLine);
        await choose('granted');
        await verify([],gaViews);
        assert.deepEqual(tags,[]);
        assert.equal(await page.evaluate(()=>window.LanderGA4.getStatus().loader),'offline');
        if(revoke)await choose('denied');
        await page.context().setOffline(false);
        await page.waitForFunction(()=>navigator.onLine);
        await page.evaluate(()=>dispatchEvent(new Event('online')));
        if(!revoke)await page.waitForFunction(()=>window.localTagLoaded);
        await verify(revoke?[]:phViews,revoke?[]:gaViews);
        assert.deepEqual(tags,revoke?[]:[stream]);
      });
    }

    for(const block of ['ga','ph','offline','firstParty']){
      await t.test('destino de contato preservado com falha em '+block,async t=>{
        const {open,page,click,tags,verify}=await isolated(t,browser,desktop,{initial:'granted',block});
        await open('/contato/');
        await click();
        // Verificamos tentativas e fila. Uma tentativa bloqueada não equivale a entrega.
        const measured=block!=='firstParty';
        await verify(measured?[...phViews,...actions]:[],measured?[...gaViews,...actions]:[]);
        assert.deepEqual(tags,measured?[stream]:[]);
        if(block==='ga'||block==='offline'){
          assert.equal(await page.evaluate(()=>window.LanderGA4.getStatus().loader),'failed');
        }
      });
    }

    if(process.env.LR_QA_GTAG_FILE)await t.test('hits locais do SDK GA4, sem transmissão',async t=>{
      const tag=fs.readFileSync(process.env.LR_QA_GTAG_FILE,'utf8');
      const {page,open,choose,click,hits,verify}=await isolated(t,browser,desktop,{tag});
      await open('/atacado/'+campaign);
      await choose('granted');
      await click();
      await until(()=>hits.some(x=>x.en==='whatsapp_open_click'),'SDK não gerou hit de contato');
      await verify([...phViews,...actions],[...gaViews,...actions]);
      assert.deepEqual(hits.map(x=>x.en).filter(n=>milestones.includes(n)).sort(),[...gaViews,...actions].sort());
      for(const hit of hits){
        assert.equal(hit.tid,stream);
        assert.equal(hit.dl,origin+'/atacado/');
      }
      assert.equal(hits.find(x=>x.en==='whatsapp_open_click')['ep.contact_path'],'direct');
      const previous=hits.length;
      await choose('denied');
      await click();
      await verify([...phViews,...actions],[...gaViews,...actions]);
      assert.equal(await page.evaluate(()=>/_ga(?:_|=)/.test(document.cookie)),false,'Cookie GA persistiu após revogação');
      assert.equal(hits.length,previous);
    });
  });
}
