// Ensaio isolado. Não carrega bibliotecas de terceiros nem envia eventos reais.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const scripts = ['measurement-v23-2.js','ga4-intent.js'].map(name =>
  new vm.Script(fs.readFileSync(path.join(process.argv[2] || 'site','assets',name),'utf8'), {filename:name}));
const bing = 'https://www.bing.com/search?q=sentinel&user=private%40example.test#fragment';
let cases = 0;

function sample({ref = bing, search = '', consent = 'granted', pathname = '/'} = {}) {
  cases++;
  const requests = [], listeners = {}, tags = [], storage = new Map();
  const memory = { getItem:k => storage.get(k) ?? null, setItem:(k,v) => storage.set(k,v),
    removeItem:k => storage.delete(k) };
  memory.setItem('lr_measurement_consent_v20', consent);
  const window = {localStorage:memory, sessionStorage:memory,
    LanderGA4Config:{enabled:true, enhancedMeasurementReviewed:true},
    addEventListener:(type,fn) => (listeners[type] ||= []).push(fn),
    dispatchEvent:e => (listeners[e.type] || []).forEach(fn => fn(e))};
  const document = {referrer:ref, body:{dataset:{},insertAdjacentElement(){}},
    head:{appendChild:t=>tags.push(t.src)}, createElement:()=>({setAttribute(){},addEventListener(){}}),
    querySelector:()=>null, addEventListener(){}};
  const context = vm.createContext({window, document, URL, URLSearchParams,
    location:{hostname:'landerrio.com.br',pathname,search}, crypto:require('node:crypto').webcrypto,
    CustomEvent:class {constructor(type,details){this.type=type;this.detail=details.detail;}},
    fetch:async (url,options) => {
      requests.push({url,policy:options.referrerPolicy,body:JSON.parse(options.body)});
      return {ok:true};
    }});
  scripts.forEach(script=>script.runInContext(context,{timeout:1500}));
  const events = window.dataLayer || [];
  const visits = requests.filter(x=>x.body.event==='site_visit');
  const configs = events.filter(e=>e[0]==='config');
  const views = events.filter(e=>e[0]==='event'&&e[1]==='page_view');
  for (const r of requests) assert.equal(r.policy,'no-referrer');
  assert.doesNotMatch(JSON.stringify([requests,events,tags,[...storage]]),
    /sentinel|private|example\.test|fragment|search\?|msclkid|utm_|entry-pass/i);
  if (consent !== 'granted' || pathname !== '/') {
    assert.equal(requests.length+events.length+tags.length,0);
    return;
  }
  assert.deepEqual([visits.length,configs.length,views.length,tags.length],[1,1,1,1]);
  const ph = visits[0].body.properties, ga = configs[0][2];
  assert.equal(views[0][2].page_referrer,ga.page_referrer);
  assert.equal(ga.page_location,'https://landerrio.com.br/');
  assert.doesNotMatch(JSON.stringify([requests,[...storage]]),/bing\.com/i);
  assert.doesNotMatch(JSON.stringify(events),/entry_channel/);
  return {ph,ga,window,requests};
}

for (const origin of ['https://www.bing.com','https://bing.com']) {
  const {ph,ga,window,requests} = sample({ref:origin+'/search?q=sentinel',search:'?q=private'});
  assert.equal(ph.entry_channel,'bing');
  assert.equal(ga.page_referrer,origin+'/');
  assert.equal(ga.campaign_source,undefined);
  assert.equal(window.LanderMeasurement.push('cta_interaction',{action:'whatsapp'}),true);
  assert.equal(requests.at(-1).body.properties.entry_channel,undefined);
  window.localStorage.setItem('lr_measurement_consent_v20','denied');
  window.dispatchEvent({type:'storage',key:'lr_measurement_consent_v20'});
  assert.equal(window.LanderMeasurement.push('cta_interaction'),false);
  assert.equal(window.LanderGA4.getStatus().consent,'denied');
}
for (const ref of ['https://www.bing.com.example.test/','https://evil.test/?host=bing.com',
  'https://entry-pass@www.bing.com/','http://bing.com/','https://bing.com:8443/',
  'https://sub.bing.com/','blob:https://www.bing.com/hash','', 'invalid']) {
  const {ph,ga}=sample({ref});
  assert.equal(ph.entry_channel,undefined);
  assert.equal(ga.page_referrer,'');
}
for (const search of ['?msclkid=private','?MsClkiD=private','?utm_medium=organic',
  '?UTM_term=sentinel','?gclid=private','?utm_source=ig&utm_medium=social']) {
  const {ph,ga}=sample({search});
  assert.equal(ph.entry_channel,undefined);
  assert.equal(ga.page_referrer,'');
  if (search.includes('utm_source=ig')) assert.equal(ga.campaign_source,'instagram');
}
sample({consent:'denied'});
sample({consent:null});
sample({pathname:'/meu-treino/'});
sample({pathname:'/business-desk/recebido/'});
assert.equal(sample({ref:'https://www.google.com.br/search?q=sentinel'}).ph.entry_channel,'google');
assert.equal(sample({ref:'https://l.instagram.com/'}).ph.entry_channel,'instagram');
console.log('OK', cases, 'cenários locais de atribuição e privacidade.');
