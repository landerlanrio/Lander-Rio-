const { chromium } = require(process.env.LR_PLAYWRIGHT || 'playwright');
const assert = require('node:assert/strict');
const origin = process.env.LR_QA_ORIGIN || 'http://127.0.0.1:8367';
assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
const routes = {
 '/conteudos/':'#contato-editorial-titulo', '/politica-editorial/':'#contato-editorial', '/marcas/':'main',
 '/marcas/cooper-pharma/':'main', '/marcas/synedica/':'main', '/conteudos/como-verificar-procedencia-canais-oficiais/':'main',
 '/conteudos/peptideos-o-que-sao/':'main', '/enciclopedia/cadernos/imc-e-composicao-corporal/':'main',
 '/enciclopedia/guias/endocrino/':'main','/enciclopedia/':'main'
};
(async()=>{
 const pack = process.env.LR_CHROMIUM_MODULE ? require(process.env.LR_CHROMIUM_MODULE) : null;
 const browser = await chromium.launch(pack ? {executablePath:await pack.executablePath(),args:pack.args.filter(a=>a!=='--single-process')} : {});
 const results=[];
 try {
  for (const width of [320,390,768,1440]) {
   const ctx=await browser.newContext({viewport:{width,height:900}});
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const page=await ctx.newPage();
   for(const [url,selector] of Object.entries(routes)){
    const response=await page.goto(origin+url);
    assert.equal(response.status(),200,url);
    assert.ok(await page.locator(selector).first().isVisible(),url);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
    assert.ok(overflow<=1,url+' overflow '+overflow);
    if(url==='/conteudos/'){
     await page.getByRole('button',{name:'Somente necessário'}).click();
     await page.getByRole('link',{name:'Falar com a redação'}).click();
     await page.waitForURL('**/politica-editorial/#contato-editorial');
     const href=await page.getByRole('link',{name:'Enviar sugestão ou correção por e-mail'}).getAttribute('href');
     assert.match(href,/^mailto:landerlanrio@outlook\.com\?subject=/);
    }
    results.push({url,width,status:200,overflow});
   }
   await ctx.close();
  }
  for (const consent of ['granted','denied']) {
   const ctx=await browser.newContext({viewport:{width:390,height:900}});
   await ctx.addInitScript(v=>localStorage.setItem('lr_measurement_consent_v20',v),consent);
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const page=await ctx.newPage();
   await page.goto(origin+'/contato/');
   const result=await page.evaluate(()=>{
    const a=document.querySelector('[data-wa]');
    if(!a) throw new Error('Link WhatsApp indisponível');
    a.addEventListener('click',e=>e.preventDefault(),{once:true});
    a.click();
    const events=window.LanderMeasurement.getSnapshot();
    const clicks=events.filter(e=>e.event==='whatsapp_open_click');
    const ref=new URL(a.href).searchParams.get('text')?.match(/Ref\. (LR-[A-Z0-9]{12})$/)?.[1];
    return {opens:clicks.length,conversation:events.filter(e=>e.event.includes('conversation')).length,has_ref:!!ref,
      matches:!!ref && clicks[0]?.contact_reference===ref};
   });
   assert.deepEqual(result,consent==='granted'?{opens:1,conversation:0,has_ref:true,matches:true}:{opens:0,conversation:0,has_ref:false,matches:false});
   results.push({url:'/contato/',consent,...result});
   await ctx.close();
  }
 } finally {await browser.close();}
 console.log(JSON.stringify({status:'PASS',scenarios:results.length,results},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
