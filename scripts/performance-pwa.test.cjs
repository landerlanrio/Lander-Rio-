'use strict';
// No HTTP requests. Run with node --test scripts/performance-pwa.test.cjs.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const {runInNewContext} = require('node:vm');

const site = path.join(__dirname, '../site');
const app = path.join(site, 'meu-treino');
const origin = 'https://landerrio.com.br';
const scope = origin + '/meu-treino/';
const manifest = JSON.parse(fs.readFileSync(path.join(app, 'app.webmanifest'), 'utf8'));
const worker = fs.readFileSync(path.join(app, 'sw.js'), 'utf8');

function simulation({failInstallation=false}={}) {
  const listeners = new Map();
  const records = new Map();
  const previous = 'lr-meutreino-static-old';
  const unrelated = 'unrelated-app';
  const stores = new Set([previous, unrelated]);
  let claimed = false;
  const caches = {
    async open(key) {
      stores.add(key);
      return {
        async addAll(requests) {
          if (failInstallation) throw Error('Simulated interrupted installation');
          for (const req of requests) {
            assert.equal(req.method, 'GET');
            assert.equal(req.cache, 'reload');
            assert.equal(req.redirect, 'error');
            assert.equal(new URL(req.url).origin, origin);
            assert(!records.has(req.url), 'No duplicate request for ' + req.url);
            records.set(req.url, 'Cached ' + req.url);
          }
        },
        async match(key) {return records.get(key);}
      };
    },
    async keys() {return [...stores];},
    async delete(key) {return stores.delete(key);}
  };
  const self = {
    registration:{scope},location:{origin},clients:{async claim() {claimed=true;}},
    addEventListener(type, fn) {listeners.set(type,fn);}
  };
  runInNewContext(worker, {self,caches,URL,Request,fetch:() => {throw Error('Unexpected request');}});
  return {
    records,stores,previous,unrelated,
    get claimed(){return claimed;},
    lifecycle(type) {
      let result;
      listeners.get(type)({waitUntil(promise) {result=promise;}});
      assert(result, 'Lifecycle must wait for completion');
      return result;
    },
    read(raw, method='GET') {
      let response;
      listeners.get('fetch')({request:new Request(new URL(raw,scope), {method}),
        respondWith(r){response=r;}});
      return response;
    }
  };
}

test('Performance app has a scoped, installable manifest and icons of the stated size', ()=>{
  for (const field of ['id','scope','start_url']) {
    assert.equal(new URL(manifest[field],scope).href,scope);
  }
  assert.equal(manifest.display,'standalone');
  for (const size of [192,512]) {
    const icon=manifest.icons.find(i=>i.sizes===size+'x'+size && i.type==='image/png');
    assert(icon);
    const bytes=fs.readFileSync(path.join(app,icon.src));
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),size);
    assert.equal(bytes.readUInt32BE(20),size);
  }
  assert(!worker.includes('__VERSION__'),'Replace service worker placeholder before release');
});

test('Every shell asset has an offline response and refers to a nonempty local file', async ()=>{
  const sw=simulation();
  await sw.lifecycle('install');
  const html=fs.readFileSync(path.join(app,'index.html'),'utf8');
  const assets=[...html.matchAll(/<(?:link|img|script)\b[^>]*?(?:src|href)="([^"]+)"/g)]
    .map(m=>m[1]);
  for(const raw of ['./', 'index.html', ...assets, ...manifest.icons.map(i=>i.src)]){
    const canonical=new URL(raw,scope).href.replace(/\/index\.html$/,'/');
    assert.equal(await sw.read(raw),'Cached '+canonical,raw);
  }
  for(const url of sw.records.keys()){
    const p=new URL(url);
    assert(!p.search && !p.hash);
    assert(p.href.startsWith(scope) || p.pathname.startsWith('/assets/'),url);
    assert(!/\/(measurement-|ga4-|commercial-|rox-)/.test(p.pathname),url);
    const filename=path.join(site,p.pathname,p.pathname.endsWith('/')?'index.html':'');
    assert(fs.statSync(filename).size>0, filename);
  }
});

test('Service worker ignores lead submissions, unknown pages and URLs carrying parameters',async ()=>{
  const sw=simulation();
  await sw.lifecycle('install');
  for(const path of ['/api/nutrition/lead','/api/workout/lead','/api/instagram/latest',
      '/.netlify/functions/commercial-lead','/treino/','/dieta/', './?query=personal',
      './app.js?id=visitor','https://example.org/meu-treino/','/release.json']) {
    assert.equal(sw.read(path),undefined,path);
  }
  for(const method of ['POST','PUT','DELETE','HEAD']) {
    assert.equal(sw.read('./',method),undefined);
  }
});

test('Interrupted upgrades preserve the old cache; activation only cleans this app',async ()=>{
  const blocked=simulation({failInstallation:true});
  await assert.rejects(blocked.lifecycle('install'),/interrupted/);
  assert(blocked.stores.has(blocked.previous));
  assert(blocked.stores.has(blocked.unrelated));
  assert.equal(blocked.claimed,false);
  const sw=simulation();
  await sw.lifecycle('install');
  assert(sw.stores.has(sw.previous));
  assert.equal(sw.claimed,false);
  await sw.lifecycle('activate');
  assert(!sw.stores.has(sw.previous));
  assert(sw.stores.has(sw.unrelated));
  assert.equal(sw.stores.size,2);
  assert.equal(sw.claimed,true);
});
