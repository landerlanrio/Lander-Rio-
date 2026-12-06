'use strict';
const {chromium,firefox,webkit,devices}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),{execFileSync}=require('node:child_process');
const out=process.argv[2];assert.ok(out);
const root=path.resolve('site'),route='/ferramentas/custo-da-proteina/';
const routes=new Map([[route,['ferramentas/custo-da-proteina/index.html','text/html; charset=utf-8']],['/assets/prumo-v1.js',['assets/prumo-v1.js','text/javascript; charset=utf-8']],['/assets/prumo-v1.css',['assets/prumo-v1.css','text/css; charset=utf-8']]]);
const csp=fs.readFileSync(path.join(root,'_headers'),'utf8').split(/\r?\n/).find(x=>x.trim().startsWith('Content-Security-Policy:')).split('Content-Security-Policy:')[1].trim();
const axe=fs.readFileSync('scripts/browser-qa/axe.min.js','utf8');
const rows=[],failures=[];
fs.mkdirSync(out,{recursive:true});
// Ephemeral loopback TLS. WebKit upgrades HTTP subresources under the unchanged production CSP.
const certDir=fs.mkdtempSync(path.join(os.tmpdir(),'prumo-loopback-'));
const key=path.join(certDir,'key.pem'),cert=path.join(certDir,'cert.pem');
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',cert],{stdio:'ignore'});
const server=https.createServer({key:fs.readFileSync(key),cert:fs.readFileSync(cert)},(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&u.pathname==='/favicon.ico'&&!u.search){res.writeHead(204);res.end();return}
 const file=routes.get(u.pathname);
 if(req.method!=='GET'||!file||u.search){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':file[1],'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff'});
 res.end(fs.readFileSync(path.join(root,file[0])));
});
async function runEngine(name,engine,origin){
 const browser=await engine.launch();
 try{
  for(const mobile of name==='webkit'?[false,true]:[false]){
   const label=name+(mobile?'-iphone13-emulated':'');
   const row={engine:label,version:browser.version(),checks:[],violations:[],errors:[],requests:[]};
   rows.push(row);
   const ctx=await browser.newContext({...mobile?devices['iPhone 13']:{viewport:{width:1280,height:900}},reducedMotion:'reduce',acceptDownloads:true,ignoreHTTPSErrors:true});
   const check=(label,value)=>{row.checks.push({name:label,pass:!!value});if(!value)throw Error(label);};
   const guard=r=>{const u=new URL(r.request().url());if(u.origin!==origin||r.request().method()!=='GET'||u.search||!routes.has(u.pathname)&&u.pathname!=='/favicon.ico'){row.errors.push('Blocked unexpected request '+u.origin+u.pathname);return r.abort()}row.requests.push(u.pathname);return r.continue()};
   try{
    await ctx.route('**/*',guard);
    const p=await ctx.newPage();
    p.on('pageerror',e=>row.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')row.errors.push(m.text())});
    const response=await p.goto(origin+route);
    await p.locator('#results').waitFor({state:'visible'});
    check('200 and production CSP',response.status()===200&&response.headers()['content-security-policy']===csp);
    check('A cost',Math.abs(Number(await p.locator('#result-0').getAttribute('data-cost25'))-120*25/720)<1e-8);
    check('B cost',Math.abs(Number(await p.locator('#result-1').getAttribute('data-cost25'))-5.25)<1e-8);
    check('No automatic storage',await p.evaluate(()=>localStorage.getItem('landerlan.prumo.v1'))===null);
    await p.locator('#a-price').fill('-5');check('Edit invalidates stale result',!await p.locator('#results').isVisible());
    await p.locator('#compare').click();check('Negative price blocked',await p.locator('#a-price').getAttribute('aria-invalid')==='true');
    await p.locator('#a-price').fill('120,00');await p.locator('#compare').click();
    check('Valid recalculation',await p.locator('#results').isVisible());
    await p.locator('#save').click();check('Save is voluntary',!!await p.evaluate(()=>localStorage.getItem('landerlan.prumo.v1')));
    await p.reload();await p.locator('#restore').click();check('Restores saved data',await p.locator('#a-price').inputValue()==='120,00');
    await p.locator('#erase').click();check('Erase removes local data',await p.evaluate(()=>localStorage.getItem('landerlan.prumo.v1'))===null);
    await p.locator('#examples').click();
    const downloadPromise=p.waitForEvent('download',{timeout:15000});
    await p.locator('#download-png').click();
    const download=await downloadPromise;const pngPath=path.join(out,label+'-card.png');await download.saveAs(pngPath);const png=fs.readFileSync(pngPath);
    check('PNG is 1080 x 1350',png.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&png.readUInt32BE(16)===1080&&png.readUInt32BE(20)===1350);
    for(const width of mobile?[390]:[320,390,768,1280]){
     if(!mobile)await p.setViewportSize({width,height:900});
     check('No overflow at '+width,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     if([390,1280].includes(width))await p.screenshot({path:path.join(out,label+'-'+width+'.png'),fullPage:true});
    }
    // No CSP bypass in the functional context. Axe injects styles of its own,
    // which WebKit correctly blocks; isolate the auditor in a separate context.
    check('No unexpected network/CSP/JS errors with original CSP',row.errors.length===0);
    const audit=await browser.newContext({...mobile?devices['iPhone 13']:{viewport:{width:1280,height:900}},reducedMotion:'reduce',ignoreHTTPSErrors:true,bypassCSP:true});
    try{
     await audit.route('**/*',guard);
     const ap=await audit.newPage();
     ap.on('pageerror',e=>row.errors.push('axe context: '+e.message));
     await ap.goto(origin+route);
     await ap.locator('#results').waitFor({state:'visible'});
     for(const width of mobile?[390]:[390,1280]){
      if(!mobile)await ap.setViewportSize({width,height:900});
      await ap.evaluate(axe+'\n;void 0');
      const v=await ap.evaluate(async()=>{const a=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return a.violations.map(x=>({id:x.id,impact:x.impact,nodes:x.nodes.map(n=>n.target)}))});
      row.violations.push({width,violations:v});
     }
    }finally{await audit.close()}
    check('No automated WCAG A/AA violations (separate auditor context)',row.violations.every(r=>r.violations.length===0));
    check('No unexpected network/JS errors during accessibility audit',row.errors.length===0);
   }catch(e){row.failure=String(e);failures.push({engine:label,failure:row.failure,violations:row.violations,errors:row.errors})}finally{await ctx.close()}
   console.log(JSON.stringify(row));
  }
 }finally{await browser.close()}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='https://127.0.0.1:'+server.address().port;
 try{for(const [name,engine] of Object.entries({chromium,firefox,webkit}))await runEngine(name,engine,origin)}
 finally{server.close();fs.rmSync(certDir,{recursive:true,force:true});const result={source_commit:process.env.PRUMO_SOURCE_SHA,rows,failures,checks:rows.flatMap(r=>r.checks).length,passed:rows.flatMap(r=>r.checks).filter(r=>r.pass).length};fs.writeFileSync(path.join(out,'matrix.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks:result.checks,passed:result.passed,failures},null,2))}
 assert.equal(failures.length,0,'Cross-browser failures');
})().catch(e=>{console.error(e);process.exitCode=1});
