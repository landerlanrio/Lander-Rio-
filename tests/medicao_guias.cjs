// Node 22+. Sem HTTP. Executa apenas medição, ponte, configuração e cronômetro.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(__dirname+'/../site'+p,'utf8');
const cal='/conteudos/calistenia-rio-de-janeiro/',ref='/conteudos/descanso-entre-series-hipertrofia/';
const base=process.argv.includes('--antes'), key='lr_measurement_consent_v20';
const paths=[...read('/sitemap.xml').matchAll(/<loc>https:\/\/landerrio\.com\.br(\/[^<]+)<\/loc>/g)].map(x=>x[1])
.filter(p=>/^\/(conteudos|enciclopedia|radar-performance|ferramentas|dieta|treino|perguntas-frequentes)\//.test(p)).sort();
for(const f of fs.readdirSync(__dirname+'/../site',{recursive:true})){
 const p='/'+f.split(require('node:path').sep).join('/');
 if(/^\/(enciclopedia|radar-performance|meu-treino)\/.*index\.html$/.test(p)){
   const route=p.slice(0,-10);
   if(!paths.includes(route))paths.push(route);
 }
}
paths.sort();
assert.equal(paths.length,79);
function storage(){
 const m=new Map();
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
}
function bus(){
 const callbacks={};
 return {addEventListener(k,f){(callbacks[k]??=[]).push(f)},dispatchEvent(e){for(const f of callbacks[e.type]||[])f(e)}};
}
function run(path,choice,wrong=false,repeat=false){
 const html=read(path+'index.html'),guide=wrong?'seo-15':html.match(/<body[^>]*data-guide="([^"]+)"/)?.[1];
 const src=[...html.matchAll(/<script[^>]*src="([^"?]+)/g)].map(x=>x[1])
 .filter(x=>/^\/assets\/(measurement-v23-2|ga4-config|ga4-intent)\.js$/.test(x));
 if(src.length)assert.deepEqual(src,['/assets/measurement-v23-2.js','/assets/ga4-config.js','/assets/ga4-intent.js']);
 const ph=[],scripts=[],out={},fields=[137,30,10].map(valueAsNumber=>({valueAsNumber,validity:{valid:true},setAttribute(){}}));
 let box;
 const timer={...bus(),querySelectorAll:()=>fields,querySelector:s=>s==='output'?out:bus()};
 const document={...bus(),referrer:'',body:{dataset:{guide},insertAdjacentElement(_,e){box=e}},
 head:{appendChild:e=>{scripts.push(e.src);e.onload()}},querySelector:s=>s==='#lr-privacy'?box:s==='#tempo-rio'?timer:null,
 createElement:()=>({...bus(),setAttribute(){},contains:()=>false,remove(){box=null}})};
 const w={...bus(),document,crypto:require('node:crypto').webcrypto,URL,URLSearchParams,CustomEvent,
 location:new URL('https://landerrio.com.br'+path+'?q=SEGREDO#SEGREDO'),localStorage:storage(),sessionStorage:storage(),
 fetch:(url,o)=>{assert.equal(url,'https://us.i.posthog.com/i/v0/e/');ph.push(JSON.parse(o.body));return Promise.resolve()}};
 if(choice)w.localStorage.setItem(key,choice);
 w.window=w;vm.createContext(w);
 const exec=p=>vm.runInContext(read(p),w,{filename:p});
 src.forEach(exec);if(repeat)src.forEach(exec);
 const ga=()=>Array.from(w.dataLayer||[]).filter(x=>x[0]==='event');
 function check(n){
   assert.deepEqual(ga().map(a=>a[1]),n?['page_view']:[],path);
   assert.deepEqual(ph.map(x=>x.event),n?['site_visit','$pageview']:[],path);
   assert.equal(scripts.length,n);
   assert(!JSON.stringify([ph,w.dataLayer]).includes('SEGREDO'));
   if(n){
     assert.equal(ph[1].properties.$current_url,'https://landerrio.com.br'+path);
     assert.equal(ga()[0][2].page_location,ph[1].properties.$current_url);
     if(guide)assert.equal(ph[0].properties.guide,guide);
   }
 }
 const pick=choice=>{if(!box)w.LanderMeasurement.showPreferences();
 box.dispatchEvent({type:'click',target:{closest:()=>({dataset:{choice}})}})};
 if(!choice||choice==='denied'||wrong){check(0);assert(!w.dataLayer);assert(!w.sessionStorage.getItem('lr_measurement_session_v20'))}
 if(!choice&&!wrong&&src.length&&[cal,ref].includes(path)){
   assert(box);pick('denied');check(0);pick('granted');check(1);
   if(path===cal){
     assert(html.includes(cal+'tempo.js'));exec(cal+'tempo.js');timer.dispatchEvent({type:'input'});
     assert.match(out.textContent,/97 min/);check(1);
   }
   pick('denied');assert(!w.LanderMeasurement.isEnabled());assert(!w.LanderGA4.getStatus().enabled);
   assert(!w.LanderMeasurement.push('guide_share'));assert(!w.sessionStorage.getItem('lr_measurement_session_v20'));check(1);
   pick('granted');check(1);
 }
 return {check,row:[path,src.length,ga().length,ph.filter(x=>x.event==='site_visit').length,ph.filter(x=>x.event==='$pageview').length]};
}
console.log(process.version,'rota | scripts | GA4 page_view | PH site_visit | PH $pageview');
for(const p of paths){
 const enabled=[ref,'/conteudos/','/perguntas-frequentes/','/ferramentas/','/ferramentas/ficha-de-treino-pdf/','/treino/','/dieta/'].includes(p)||
 (p===cal&&!base)||/data-guide="seo-0[1-8]"/.test(read(p+'index.html'));
 const r=run(p,'granted');console.log(...r.row);r.check(+enabled);
 run(p,'denied');run(p,null);
}
for(const p of base?[ref]:[ref,cal])run(p,'granted',false,true).check(1);
if(!base)run(cal,'granted',true).check(0);
console.log('OK',paths.length,'rotas. Consentimento salvo, recusa, ausência de escolha e ciclos nos guias instrumentados de referência.');
