// Replay consecutive navigations in a single synthetic tab. No browser, network or real data.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const site=path.join(__dirname,'../site');
const guide='/conteudos/descanso-entre-series-hipertrofia/';
const bio='?utm_source=instagram&utm_medium=social&utm_campaign=lr-2026121601&utm_content=bio';
const story='?utm_source=instagram&utm_medium=social&utm_campaign=lr-2026121602&utm_content=story';
function storage(){
  const m=new Map();
  return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
}
function visit(tab,pathname,search='',choice='granted'){
  const read=file=>fs.readFileSync(path.join(site,file),'utf8');
  const html=read(pathname+'index.html'), handlers={}, events=[];
  const local=storage();
  if(choice)local.setItem('lr_measurement_consent_v20',choice);
  const context={
    location:{hostname:'landerrio.com.br',pathname,search},
    document:{referrer:'',body:{dataset:{guide:html.match(/data-guide="([^"]+)"/)?.[1]},insertAdjacentElement(){}},
      head:{appendChild(){}},querySelector:()=>null,querySelectorAll:()=>[],
      createElement:()=>({addEventListener(){},setAttribute(){}}),addEventListener(){}},
    URL,URLSearchParams,crypto:webcrypto,CustomEvent,localStorage:local,sessionStorage:tab,
    addEventListener:(k,f)=>(handlers[k]??=[]).push(f),
    dispatchEvent:e=>(handlers[e.type]||[]).forEach(f=>f(e)),
    fetch:async(u,p)=>{events.push(JSON.parse(p.body));return {ok:true}}
  };
  context.window=context;
  const ctx=vm.createContext(context);
  for (const m of html.matchAll(/<script [^>]*?src="\/(assets\/(?:measurement-v23-2|ga4-intent|ga4-config|commercial-request)\.js)/g))
    vm.runInContext(read(m[1]),ctx);
  const form=JSON.parse(tab.getItem('lr_commercial_origin_v1')||'{}');
  const config=(context.dataLayer||[]).find(args=>args[0]==='config')?.[2];
  return {form,events,config,campaign:events[0]?.properties?.campaign};
}
test('direct campaign remains available to the form on internal navigation',()=>{
  const tab=storage();
  const start=visit(tab,'/',bio);
  assert.equal(start.config.campaign_name,'lr-2026121601');
  const end=visit(tab,'/varejo/');
  assert.equal(end.form.utm_campaign,'lr-2026121601');
  assert.equal(end.campaign,'lr-2026121601');
});
test('a story on the public guide clears the previous commercial campaign without importing educational paths',()=>{
  const tab=storage();
  visit(tab,'/',bio);
  const entry=visit(tab,guide,story);
  assert.equal(entry.config.campaign_name,'lr-2026121602');
  assert.equal(entry.config.campaign_content,'story');
  const end=visit(tab,'/varejo/');
  assert.equal(end.campaign,'lr-2026121602');
  assert.deepEqual(end.form,{entry_path:'/',page_path:'/varejo/'});
});
for(const signal of ['gclid','msclkid','FBCLID','utm_content','utm_term','UTM_SOURCE']){
  test('a new '+signal+' drops old credit and never stores the value',()=>{
    const tab=storage();
    visit(tab,'/',bio);
    const entry=visit(tab,guide,'?'+signal+'=SENTINEL');
    const end=visit(tab,'/atacado/');
    assert.equal(end.campaign,undefined);
    assert.equal(end.form.utm_campaign,undefined);
    assert.doesNotMatch(JSON.stringify([entry,end,tab.getItem('lr_attribution_v20')]),/SENTINEL/);
  });
}
for(const choice of ['denied',null]){
  test('refused or absent consent clears all campaign details: '+choice,()=>{
    const tab=storage();
    visit(tab,'/',bio);
    const end=visit(tab,guide,story,choice);
    assert.deepEqual(end.events,[]);
    assert.equal(end.config,undefined);
    assert.equal(end.form.utm_campaign,undefined);
    assert.equal(tab.getItem('lr_attribution_v20'),null);
  });
}
