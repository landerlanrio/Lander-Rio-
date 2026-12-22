'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const {webcrypto} = require('node:crypto');

const host = 'landerrio.com.br';
const key = 'lr_measurement_consent_v20', sessionKey = 'lr_ph_session_v1';
const initial = Date.parse('2026-12-04T00:00:00.035Z');
const source = ['measurement-v23-2.js', 'ga4-config.js', 'ga4-intent.js'].map(name =>
  new vm.Script(fs.readFileSync(path.join(__dirname, '../site/assets', name), 'utf8'), {filename:name})
);
function storage(){
  const m = new Map();
  return {getItem:k=>m.get(k)??null, setItem:(k,v)=>m.set(k,String(v)), removeItem:k=>m.delete(k)};
}
function load({state='granted', hostname=host, pathname='/', guide, tab=storage(),
               now=initial, crypto=webcrypto, fail=false, beforeSend,legacy=false}={}){
  const clock = {now}, local = storage(), handlers = {}, posts = [], scripts = [];
  if(state!==null)local.setItem(key,state);
  const sandbox = {
    crypto,URL,URLSearchParams,sessionStorage:tab,localStorage:local,
    Date:class extends Date {static now(){return clock.now;}},
    location:{hostname,pathname,search:'?utm_source=ig&utm_medium=social&email=sentinel',hash:'#sentinel'},
    document:{
      referrer:'https://example.invalid/sentinel',
      body:{dataset:{guide},insertAdjacentElement(){}},
      head:{appendChild:s=>{scripts.push(s);s.onload()}},
      querySelector:()=>null,addEventListener(){},createElement:()=>({setAttribute(){},addEventListener(){}})
    },
    addEventListener:(k,f)=>(handlers[k]??=[]).push(f),
    dispatchEvent:e=>(handlers[e.type]||[]).forEach(f=>f(e)),
    CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail;}},
    fetch: (url,opts)=>{
      assert.equal(url,'https://us.i.posthog.com/i/v0/e/');
      assert.equal(opts.credentials,'omit');
      assert.equal(opts.referrerPolicy,'no-referrer');
      assert.equal(opts.keepalive,true);
      posts.push(JSON.parse(opts.body));
      return fail?Promise.reject(new Error('offline')):Promise.resolve({ok:true});
    }
  };
  sandbox.window=sandbox;
  if(beforeSend)sandbox.addEventListener('lander:measurement',()=>beforeSend(local));
  const ctx=vm.createContext(sandbox);
  if(legacy)vm.runInContext('Object.hasOwn=undefined',ctx);
  const run=()=>source.forEach(script=>script.runInContext(ctx));
  run();
  function consent(value){
    if(value===null)local.removeItem(key);else local.setItem(key,value);
    sandbox.dispatchEvent({type:'storage',key});
  }
  const ga=()=>Array.from(sandbox.dataLayer||[]).filter(a=>a[0]==='event').map(a=>a[1]);
  const gaParams=name=>(sandbox.dataLayer||[]).filter(a=>a[0]==='event'&&a[1]===name).map(a=>a[2]);
  return {tab,local,clock,posts,consent,run,ga,gaParams,scripts,api:sandbox.LanderMeasurement};
}
const names=x=>x.posts.map(p=>p.event);
const sid=p=>p.properties.$session_id;
const visit=['site_visit','$pageview'];
function verifySession(post, epoch){
  assert.match(sid(post),/^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.equal(parseInt(sid(post).replaceAll('-','').slice(0,12),16),epoch);
  assert.ok(epoch<=Date.parse(post.timestamp)&&Date.parse(post.timestamp)<epoch+86400000);
  assert.notEqual(sid(post),post.properties.distinct_id);
}
test('web: exactly one native view, custom visit and GA page view across duplicate loads',()=>{
  const x=load();
  x.run();
  for(const name of ['site_visit','$screen','$pageview'])assert.equal(x.api.push(name),false);
  assert.deepEqual(names(x),visit);
  assert.deepEqual(x.ga(),['page_view']);
  assert.equal(x.scripts.length,1);
  assert.equal(x.api.getSnapshot().length,1);
  assert.equal(x.api.getSnapshot()[0].event,'site_visit');
  const [custom,native]=x.posts;
  assert.equal(sid(custom),sid(native));
  assert.equal(custom.properties.distinct_id,native.properties.distinct_id);
  assert.equal(custom.timestamp,native.timestamp);
  verifySession(native,initial);
});
test('web: all public views use clean paths and omit commercial identifiers and URL parameters',()=>{
  for(const pathname of ['/','/atacado/','/varejo/','/contato/','/business-desk/','/entregas/',
    '/perguntas-frequentes/','/sobre/','/ferramentas/','/ferramentas/ficha-de-treino-pdf/','/treino/','/dieta/','/conteudos/']){
    const x=load({pathname});
    assert.deepEqual(names(x),visit);
    assert.deepEqual(x.ga(),['page_view']);
    const [custom,native]=x.posts,p=native.properties;
    assert.equal(p.$current_url,'https://'+host+pathname);
    assert.equal(p.$pathname,pathname);
    assert.equal(p.$host,host);
    assert.equal(p.$ip,null);
    assert.equal(p.$geoip_disable,true);
    assert.equal(p.$process_person_profile,false);
    assert.equal(custom.properties.source,'instagram');
    assert.equal(custom.properties.$current_url,undefined);
    assert.doesNotMatch(JSON.stringify(p),/sentinel|contact_reference|utm_|referrer|user_agent|email|instagram|[#?]/i);
    assert.doesNotMatch(JSON.stringify(x.posts),/sentinel/);
  }
});
test('web: a reviewed guide tag cannot authorize an arbitrary or sensitive path',()=>{
  const pathname='/conteudos/como-organizar-semana-treino/';
  assert.deepEqual(names(load({pathname,guide:'seo-01'})),visit);
  assert.deepEqual(names(load({pathname,guide:'seo-02'})),[]);
  for(const p of ['/marcas/','/enciclopedia/','/privacidade','/conteudos/private-123/','/business-desk/recebido/']){
    for(const guide of ['seo-01',undefined]){
      const x=load({pathname:p,guide});
      assert.equal(x.api.isEnabled(),false);assert.deepEqual(names(x),[]);assert.equal(x.scripts.length,0);
    }
  }
});
test('web: denial or unknown consent creates no session or network traffic',()=>{
  for(const state of ['denied','other',null]){
    const tab=storage();tab.setItem(sessionKey,'stale');
    const x=load({state,tab});
    assert.deepEqual(names(x),[]);assert.equal(x.scripts.length,0);assert.equal(tab.getItem(sessionKey),null);
    assert.equal(x.api.push('site_visit'),false);
    x.consent('granted');x.consent('granted');
    assert.deepEqual(names(x),visit);assert.deepEqual(x.ga(),['page_view']);
  }
});
test('web: revocation clears tab data, regrant never replays a view or reuses the session',()=>{
  const x=load();
  x.consent('denied');
  for(const k of [sessionKey,'lr_measurement_session_v20','lr_attribution_v20'])assert.equal(x.tab.getItem(k),null);
  assert.equal(x.api.push('whatsapp_open_click'),false);
  assert.deepEqual(names(x),visit);
  x.consent('granted');
  x.api.push('whatsapp_open_click');
  assert.deepEqual(names(x),[...visit,'whatsapp_open_click']);
  assert.deepEqual(x.ga(),['page_view','whatsapp_open_click']);
  assert.notEqual(sid(x.posts[0]),sid(x.posts[2]));
  assert.notEqual(x.posts[0].properties.distinct_id,x.posts[2].properties.distinct_id);
});
test('web: last moment withdrawal blocks both pending sends',()=>{
  const x=load({beforeSend:local=>local.setItem(key,'denied')});
  assert.deepEqual(names(x),[]);assert.equal(x.tab.getItem(sessionKey),null);
});
test('web: preview, local and lookalike domains have no transport and no native session',()=>{
  for(const hostname of ['localhost','lander-rio-commercial-hml-20261122.netlify.app',host+'.invalid','www.'+host]){
    const x=load({hostname});
    x.api.push('cta_interaction');
    assert.deepEqual(names(x),[]);assert.equal(x.scripts.length,0);assert.equal(x.tab.getItem(sessionKey),null);
  }
});
test('web: navigation and CTA keep the session, independent tab gets another',()=>{
  const x=load(),y=load({tab:x.tab,pathname:'/treino/',now:initial+750});
  assert.deepEqual(names(y),visit);assert.deepEqual(y.ga(),['page_view']);
  y.api.push('whatsapp_open_click',{$session_id:'sentinel',$current_url:'sentinel',raw:'sentinel'});
  for(const post of y.posts){verifySession(post,initial);assert.equal(sid(post),sid(x.posts[0]));}
  assert.doesNotMatch(JSON.stringify(y.posts),/sentinel|contact_reference/);
  assert.notEqual(sid(load().posts[0]),sid(x.posts[0]));
});
test('web: session expires at 30 minutes of inactivity, but not a millisecond earlier',()=>{
  const x=load(),offset=1800000;
  x.clock.now+=offset-1;x.api.push('hero_view');
  assert.equal(sid(x.posts.at(-1)),sid(x.posts[0]));
  x.clock.now+=offset;x.api.push('cta_interaction');
  verifySession(x.posts.at(-1),x.clock.now);
  assert.notEqual(sid(x.posts.at(-1)),sid(x.posts[0]));
});
test('web: absolute session lifetime stays below 24h even during continuous activity',()=>{
  const x=load();
  for(let i=1;i<96;i++){x.clock.now+=900000;x.api.push('cta_interaction');assert.equal(sid(x.posts.at(-1)),sid(x.posts[0]));}
  x.clock.now+=900000;x.api.push('cta_interaction');
  verifySession(x.posts.at(-1),initial+86400000);
  assert.notEqual(sid(x.posts.at(-1)),sid(x.posts[0]));
});
test('web: clock rollback, corrupted state and invalid UUIDs rotate safely',()=>{
  const x=load();
  x.clock.now-=10;x.api.push('hero_view');verifySession(x.posts.at(-1),initial-10);
  for(const raw of ['{','null',JSON.stringify({id:'sentinel',last:initial}),JSON.stringify({id:sid(x.posts[0]),last:initial+1000})]){
    x.tab.setItem(sessionKey,raw);x.api.push('cta_interaction');
    verifySession(x.posts.at(-1),initial-10);
    assert.notEqual(sid(x.posts.at(-1)),sid(x.posts[0]));
  }
});
test('web: storage unavailable keeps volatile session and still honors revocation',()=>{
  const unavailable=()=>{throw Error('no storage')};
  const x=load({tab:{getItem:unavailable,setItem:unavailable,removeItem:unavailable}});
  x.api.push('cta_interaction');verifySession(x.posts[0],initial);
  assert.equal(sid(x.posts.at(-1)),sid(x.posts[0]));
  x.consent(null);assert.equal(x.api.push('whatsapp_open_click'),false);
});
test('web: secure randomness unavailable keeps the custom visit without forging a session',()=>{
  const x=load({crypto:{randomUUID:()=>webcrypto.randomUUID()}});
  assert.deepEqual(names(x),['site_visit']);assert.equal(sid(x.posts[0]),undefined);
  assert.deepEqual(x.ga(),['page_view']);
});
test('web: rejected requests do not replay either view',async()=>{
  const x=load({fail:true});await Promise.resolve();x.consent('granted');
  assert.deepEqual(names(x),visit);assert.deepEqual(x.ga(),['page_view']);
});
test('web: all instrumented HTML routes match the approved eligibility set',()=>{
  const site=path.join(__dirname,'../site');
  const reviewed=new Set(['/','/atacado/','/varejo/','/contato/','/business-desk/','/entregas/',
    '/perguntas-frequentes/','/sobre/','/ferramentas/','/ferramentas/ficha-de-treino-pdf/','/treino/','/dieta/','/conteudos/']);
  let total=0, eligible=0;
  for(const file of fs.readdirSync(site,{recursive:true}).filter(f=>f.endsWith('.html'))){
    const html=fs.readFileSync(path.join(site,file),'utf8');
    if(!html.includes('/assets/measurement-v23-2.js'))continue;
    total++;
    const pathname='/'+file.split(path.sep).join('/').replace(/index\.html$/,'').replace(/\.html$/,'');
    const guide=html.match(/data-guide="(seo-\d\d)"/)?.[1];
    const allowed=reviewed.has(pathname)||Boolean(guide&&pathname.startsWith('/conteudos/'));
    const x=load({pathname,guide});
    assert.deepEqual(names(x),allowed?visit:[],pathname);
    assert.deepEqual(x.ga(),allowed?['page_view']:[],pathname);
    if(allowed){
      eligible++;
      assert.equal(x.posts[1].properties.$current_url,'https://'+host+pathname);
      assert.equal(sid(x.posts[0]),sid(x.posts[1]));
    }
    for(const option of [{state:'denied'},{hostname:'preview.invalid'}]){
      const other=load({pathname,guide,...option});
      assert.deepEqual(names(other),[],pathname);assert.deepEqual(other.ga(),[],pathname);
    }
  }
  assert.deepEqual({total,eligible},{total:55,eligible:23});
});

test('web: an older engine without Object.hasOwn can use reviewed routes',()=>{
  assert.deepEqual(names(load({legacy:true})),visit);
  assert.deepEqual(names(load({legacy:true,pathname:'/conteudos/rir-o-que-significa/',guide:'seo-03'})),visit);
  assert.deepEqual(names(load({legacy:true,pathname:'/marcas/'})),[]);
});

test('rest guide: consent gates both resource links and omits arbitrary data',()=>{
  for(const state of [null, 'denied', 'granted']){
    const x=load({state,pathname:'/conteudos/descanso-entre-series-hipertrofia/',guide:'seo-15'});
    const actions=['open-training-sheet','open-diary'];
    for(const action of actions)x.api.push('cta_interaction',{action,placement:'content',elapsed:'SENTINEL_TIME'});
    assert.deepEqual(x.posts.filter(p=>p.event==='cta_interaction').map(p=>p.properties.action),state==='granted'?actions:[]);
    assert.deepEqual(x.ga(),state==='granted'?['page_view','cta_interaction','cta_interaction']:[]);
    assert.ok(!JSON.stringify(x.posts).includes('SENTINEL_TIME'));
    x.consent('denied');
    assert.equal(x.api.push('cta_interaction',{action:actions[0]}),false);
  }
});

function verifyContact(x,journey){
  for(const name of ['whatsapp_open_click','commercial_request_saved']){
    const prior=x.gaParams(name).length;
    const fields={contact_path:'sentinel',receipt:'sentinel',email:'sentinel',backend_confirmed:true,profile:'atacado'};
    assert.ok(x.api.push(name,fields));
    const ga=x.gaParams(name).at(-1), ph=x.posts.at(-1);
    assert.equal(x.gaParams(name).length,prior+1);
    assert.equal(ph.event,name);
    for(const payload of [ga,ph.properties]){
      assert.equal(payload.contact_path,journey);
      assert.equal(payload.measurement_version,'web-20261222-v4');
      assert.equal(payload.profile,'atacado');
      assert.doesNotMatch(JSON.stringify(payload),/sentinel|receipt|backend_confirmed/);
    }
    assert.doesNotMatch(JSON.stringify(ga),/distinct_id|session_id|contact_reference/);
  }
}
test('contact path • only an observed tool milestone counts, in order, within the same tab',()=>{
  const a=load({pathname:'/ferramentas/'});
  assert.equal(a.api.push('utility_started'),false);
  const guide=load({tab:a.tab,guide:'seo-15',pathname:'/conteudos/descanso-entre-series-hipertrofia/'});
  guide.api.push('cta_interaction',{action:'open-training-sheet'});
  const visit=load({tab:a.tab,pathname:'/treino/'});
  assert.equal(visit.api.push('whatsapp_open_click'),false);
  const contact=load({tab:a.tab,pathname:'/atacado/'});
  verifyContact(contact,'direct');
  assert.ok(visit.api.push('utility_started'));
  assert.equal(visit.posts.at(-1).properties.contact_path,undefined);
  verifyContact(contact,'after_utility');
  verifyContact(load({tab:a.tab,pathname:'/varejo/'}),'after_utility');
  verifyContact(load({pathname:'/varejo/'}),'direct');
  verifyContact(load({tab:a.tab,now:initial+1800000}),'direct');
});
test('contact path • no unsupported inferences with blocked, corrupt, legacy or stale session state',()=>{
  const tab=storage();tab.setItem(sessionKey,'{');
  verifyContact(load({tab}),'unknown');
  const old=JSON.parse(tab.getItem(sessionKey));delete old.toolSeen;tab.setItem(sessionKey,JSON.stringify(old));
  verifyContact(load({tab}),'unknown');
  const unavailable=()=>{throw Error('unavailable')};
  verifyContact(load({tab:{getItem:unavailable,setItem:unavailable,removeItem:unavailable}}),'unknown');
  const x=load(); x.clock.now+=1800000;verifyContact(x,'unknown');
});
test('contact path • consent resets context and a duplicate receipt is not a second request',()=>{
  const visit=load({pathname:'/dieta/'});
  assert.equal(visit.api.push('utility_registration_confirmed'),false);
  assert.ok(visit.api.push('utility_result_displayed'));
  const x=load({tab:visit.tab,pathname:'/contato/'});
  verifyContact(x,'after_utility');
  const n=x.posts.length;
  assert.equal(x.api.push('commercial_request_saved',{backend_confirmed:true,duplicate:true}),false);
  x.consent('denied');
  assert.equal(x.tab.getItem(sessionKey),null);
  assert.equal(x.api.push('whatsapp_open_click'),false);
  assert.equal(x.posts.length,n);
  x.consent('granted');
  verifyContact(x,'unknown');
});
test('contact path • a new action in a long-lived tool tab updates context without replaying events',()=>{
 for(const action of ['utility_started','utility_result_displayed']){
  const tool=load({pathname:'/treino/'});
  assert.ok(tool.api.push(action));
  const old=sid(tool.posts.at(-1));
  tool.clock.now+=31*60*1000;
  assert.equal(tool.api.push(action),false);
  assert.equal(tool.gaParams(action).length,1);
  assert.equal(names(tool).filter(n=>n===action).length,1);
  const x=load({tab:tool.tab,pathname:'/atacado/',now:tool.clock.now+10});
  assert.notEqual(sid(x.posts[0]),old);
  verifyContact(x,'after_utility');
 }
});
