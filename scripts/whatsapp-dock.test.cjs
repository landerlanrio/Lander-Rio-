'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = path.join(__dirname,'..');
const dock = path.join(base,'prototypes/whatsapp-dock/equipe.js');
const assets = path.join(base,'site/assets');
require('../prototypes/whatsapp-dock/test.cjs');

let playwright;
try { playwright = require('playwright'); }
catch (e) { if(e.code!=='MODULE_NOT_FOUND') throw e; }

// Mesma estrutura dos controles. Os botões apontam para um domínio reservado.
// Nenhuma requisição sai do navegador, inclusive nos testes com consentimento.
const html = `<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{margin:0;height:3200px;overflow-anchor:none}
#lr-privacy{position:fixed;bottom:0;left:0;right:0;height:130px;background:white;z-index:100}
#lr-privacy p{margin:3px 6px;font:14px/17px sans-serif}
#lr-privacy a{display:inline;min-height:0}
#lr-privacy .privacy-actions{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:0 6px}
#lr-privacy button{justify-content:center;min-width:0;font:14px/17px sans-serif}
.lr-equipe-dock{position:fixed;bottom:calc(14px + var(--equipe-offset,0px));right:14px;background:lime}
.lr-equipe-dock:not([hidden]){display:flex}
a,button{display:inline-flex;min-height:48px;align-items:center}
#next{position:absolute;top:1400px;left:20px;height:48px}
</style><body><main>
<a data-placement="hero" data-wa href="https://example.invalid/">Contato</a>
<a id="next" data-wa data-placement="closing" href="https://example.invalid/">Contato alternativo</a>
</main><div hidden class="lr-equipe-dock">
<a class="lr-equipe" data-wa href="https://example.invalid/">WhatsApp</a>
<button aria-expanded="true">Recolher</button></div><footer style="position:absolute;top:3100px">Fim</footer></body></html>`;

for (const engine of ['chromium','firefox','webkit']) {
  const browserType = playwright?.[engine];
  const ready = browserType && fs.existsSync(browserType.executablePath());
  test('Atalho de contato e consentimento em ' + engine, {skip: !ready,timeout:60000}, async () => {
    const browser=await browserType.launch({headless:true});
    try {
      for (const [width,height] of [[320,568],[390,844]]) {
        const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
        const entry='https://landerrio.com.br/contato/';
        await context.route('**/*', route => route.request().url()===entry
          ? route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}) : route.abort());
        const page=await context.newPage();
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(entry,{referer:'https://www.google.com/'});
        await page.evaluate(()=>{
          window.captured=[];
          window.fetch=async(url,init)=>{
            if(new URL(url).hostname==='us.i.posthog.com')window.captured.push(JSON.parse(init.body));
            return new Response('{}');
          };
          document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true);
        });
        for(const file of ['commerce-v21.js','measurement-v23-2.js','ga4-config.js','ga4-intent.js'])
          await page.addScriptTag({path:path.join(assets,file)});
        await page.addScriptTag({path:dock});
        const shown=() => page.waitForFunction(()=>{
          const box=document.querySelector('.lr-equipe-dock').getBoundingClientRect();
          const banner=document.querySelector('#lr-privacy');
          return box.height>=44 && box.top>0 && box.bottom <= (banner?.getBoundingClientRect().top ?? innerHeight);
        },null,{timeout:5000});
        const hidden=()=>page.waitForFunction(()=>document.querySelector('.lr-equipe-dock').hidden,null,{timeout:5000});
        await page.evaluate(()=>scrollTo(0,1500-innerHeight));
        await shown();
        await page.locator('a.lr-equipe').click({timeout:3000});
        assert.equal(await page.evaluate(()=>window.captured.length),0);
        assert.equal(await page.evaluate(()=>window.dataLayer?.length || 0),0);
        await page.evaluate(()=>scrollTo(0,1650-innerHeight));
        await hidden();
        await page.evaluate(()=>scrollTo(0,1500-innerHeight));
        await shown();
        assert.equal(await page.locator('[data-choice]').evaluateAll(nodes=>nodes.length===2 && nodes.every(n=>{
          const r=n.getBoundingClientRect();
          return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth && r.height>=44;
        })),true);
        await page.locator('[data-choice="granted"]').click({timeout:4000});
        await hidden();
        await page.evaluate(()=>scrollTo(0,1200-innerHeight));
        await shown();
        await page.locator('a.lr-equipe').click({timeout:3000});
        const result=await page.evaluate(()=>{
          const visit=captured.find(x=>x.event==='site_visit')?.properties;
          const hits=captured.filter(x=>x.event==='whatsapp_open_click');
          const wa=hits[0]?.properties;
          const ga=(window.dataLayer||[]).filter(x=>x[0]==='event'&&x[1]==='whatsapp_open_click');
          return [hits.length,ga.length,!!visit?.$session_id && visit.$session_id===wa?.$session_id,
                  wa?.placement,ga[0]?.[2]?.placement,wa?.contact_path];
        });
        assert.deepEqual(result,[1,1,true,'mobile-sticky','mobile-sticky','direct']);
        assert.deepEqual(errors,[]);
        await context.close();
      }
    } finally {await browser.close();}
  });
}
