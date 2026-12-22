'use strict';
// The isolated homologation job installs the pinned Playwright build in NODE_PATH.
// All origins are intercepted before the first navigation. A fresh context never
// uses the operator's profile, real preferences, live endpoints or tracking SDK.
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

if (process.env.LR_PH_BROWSER_QA==='1' || (process.env.GITHUB_ACTIONS==='true' &&
    process.env.GITHUB_JOB==='isolated-commercial-review')) {
  const playwright = require('playwright');
  const site=path.join(__dirname,'../site');
  const host='https://landerrio.com.br';
  const preview='https://lander-rio-commercial-hml-20261122.netlify.app';
  const scripts=['measurement-v23-2.js','ga4-config.js','ga4-intent.js'];
  const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'+
    scripts.map(s=>'<script defer src="/assets/'+s+'"></script>').join('')+
    '<button data-privacy-open>Preferências</button><footer></footer>';
  for(const engine of (process.env.CHROMIUM?['chromium']:['chromium','firefox','webkit'])){
    test('isolated web analytics in '+engine,{timeout:60000},async()=>{
      const browser=await playwright[engine].launch({headless:true,executablePath:process.env.CHROMIUM});
      try{
        const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
        await ctx.route('**/*',route=>{
          const u=new URL(route.request().url());
          if(![host,preview].includes(u.origin))return route.abort();
          if(['/', '/treino/', '/marcas/'].includes(u.pathname)){
            return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html,
              headers:{'Content-Security-Policy':"default-src 'none'; script-src 'self'; connect-src 'none'"}});
          }
          if(scripts.some(s=>u.pathname==='/assets/'+s)){
            return route.fulfill({status:200,contentType:'application/javascript',
              body:fs.readFileSync(path.join(site,u.pathname),'utf8')});
          }
          return route.abort();
        });
        await ctx.addInitScript(()=>{
          window.attempts=[];
          window.fetch=async(url,opts)=>{
            const {event,properties}=JSON.parse(opts.body);
            window.attempts.push({url,event,properties,policy:opts.referrerPolicy});
            return new Response('{}');
          };
        });
        const page=await ctx.newPage();
        page.setDefaultTimeout(5000);
        const state=()=>page.evaluate(()=>({
          posts:window.attempts,ga:(window.dataLayer||[]).filter(x=>x[0]==='event').map(x=>x[1])
        }));
        const choose=async value=>page.locator('[data-choice="'+value+'"]').click();
        const open=async()=>page.locator('[data-privacy-open]').click();
        const empty={posts:[],ga:[]};
        const verify=(s,pathname)=>{
          assert.deepEqual(s.posts.map(p=>p.event),['site_visit','$pageview']);
          assert.deepEqual(s.ga,['page_view']);
          assert.doesNotMatch(JSON.stringify(s),/do-not-copy|secret-param/);
          const p=s.posts[1].properties;
          assert.equal(p.$current_url,host+pathname);
          assert.equal(p.$pathname,pathname);
          assert.match(p.$session_id,/^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
          assert.equal(p.$session_id,s.posts[0].properties.$session_id);
          assert.ok(s.posts.every(x=>x.policy==='no-referrer'&&x.url==='https://us.i.posthog.com/i/v0/e/'));
          return p.$session_id;
        };
        await page.goto(host+'/?secret-param=do-not-copy#hidden');
        assert.deepEqual(await state(),empty);
        await choose('denied');assert.deepEqual(await state(),empty);
        await open();await choose('granted');
        const sid=verify(await state(),'/');
        await page.goto(host+'/treino/?secret-param=do-not-copy');
        assert.equal(verify(await state(),'/treino/'),sid);
        const verifyPosts=(await state()).posts;
        await open();await choose('denied');
        assert.equal(await page.evaluate(()=>window.LanderMeasurement.push('whatsapp_open_click')),false);
        assert.equal(await page.evaluate(()=>sessionStorage.getItem('lr_ph_session_v1')),null);
        await open();await choose('granted');
        // CSP impediu o SDK. A revogação deve eliminar a fila, sem repetir a visita.
        assert.deepEqual(await state(),{posts:verifyPosts,ga:[]});
        await page.evaluate(()=>window.LanderMeasurement.push('cta_interaction'));
        assert.notEqual((await state()).posts.at(-1).properties.$session_id,sid);
        await page.goto(host+'/marcas/');assert.deepEqual(await state(),empty);
        await page.goto(preview+'/');await choose('granted');assert.deepEqual(await state(),empty);
      }finally{await browser.close();}
    });
  }
}

// Reuse the job that already provisions all three engines, without a second CI workflow.
if (process.env.GITHUB_ACTIONS==='true' && process.env.GITHUB_JOB==='isolated-commercial-review') {
  require('../tests/measurement.test.cjs');
}
