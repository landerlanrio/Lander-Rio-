const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.LR_QA_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
  try {
    const context = await browser.newContext({serviceWorkers:'block', viewport:{width:390,height:844}});
    const site = path.resolve(__dirname, '../../site');
    const captured = [];
    const origin = 'https://landerrio.com.br';
    await context.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.hostname === 'us.i.posthog.com') {
        captured.push(request.postDataJSON());
        return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':origin},body:'{}'});
      }
      if (url.hostname === 'www.googletagmanager.com') return route.fulfill({contentType:'text/javascript',body:''});
      if (url.origin !== origin || request.method()!=='GET') return route.abort();
      let file = path.join(site, url.pathname);
      if(url.pathname.endsWith('/')) file = path.join(file, 'index.html');
      try {return await route.fulfill({path:file});} catch {return route.fulfill({status:404,body:''});}
    });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(origin+'/?utm_source=ig&utm_medium=social&utm_campaign=lr-261203&secret=discard');
    await page.getByRole('button',{name:'Só essenciais'}).click();
    assert.equal(captured.length,0);
    await page.evaluate(()=>window.LanderMeasurement.showPreferences());
    await page.getByRole('button',{name:'Permitir medição'}).click();
    await page.waitForFunction(()=>window.LanderGA4?.getStatus().consent==='granted');
    const clicked=page.locator('a[data-wa]:visible').first();
    await clicked.evaluate(a=>a.addEventListener('click',e=>e.preventDefault(),{once:true}));
    const done=page.waitForRequest(r=>r.url().includes('posthog') && r.postDataJSON().event==='whatsapp_open_click');
    await clicked.click();
    await done;
    await page.waitForFunction(()=>window.dataLayer.some(x=>x[1]==='whatsapp_open_click'));
    const capture = captured.filter(p=>p.event==='whatsapp_open_click');
    assert.equal(capture.length,1);
    assert.equal(capture[0].properties.source,'instagram');
    assert.equal(capture[0].properties.campaign,'lr-261203');
    const events = await page.evaluate(()=>window.dataLayer.filter(x=>x[0]==='event').map(x=>[x[1],x[2]]));
    assert.equal(events.filter(x=>x[0]==='page_view').length,1);
    assert.equal(events.filter(x=>x[0]==='generate_lead').length,0);
    assert.doesNotMatch(JSON.stringify([captured,events]),/secret=discard|wa\.me/);
    await page.evaluate(()=>window.LanderMeasurement.showPreferences());
    await page.getByRole('button',{name:'Só essenciais'}).click();
    assert.equal(await page.evaluate(()=>window.LanderMeasurement.push('whatsapp_open_click')),false);
    console.log(JSON.stringify({posthog:captured.map(p=>p.event),ga4:events.map(x=>x[0]),requestAfterRevocation:false}));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
