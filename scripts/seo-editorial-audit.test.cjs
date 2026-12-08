'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const site=join(__dirname,'../site');
const origin='https://landerrio.com.br';
const educational=/^\/(?:conteudos|treino|dieta|ferramentas|enciclopedia\/cadernos|radar-performance|sobre|equipe|politica-editorial)\//;
const exclude=/(?:fornecedor|marcas|procedencia|peptideos|farmac|substancia|hormon|anaboliz)/i;
const dateOk=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
function verify(html,p) {
 const tags=[...html.matchAll(/<(?:link|meta)\b[^>]+>/gi)].map(m=>Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(a=>[a[1].toLowerCase(),a[2]])));
 const pick=(k,v)=>tags.filter(t=>t[k]?.toLowerCase()===v);
 assert.deepEqual(pick('rel','canonical').map(x=>x.href),[origin+p],p+' canonical');
 assert.deepEqual(pick('property','og:url').map(x=>x.content),[origin+p],p+' og:url');
 assert.equal((html.match(/<h1\b/gi)||[]).length,1,p+' H1');
 assert.ok(!pick('name','robots').some(x=>/\bnoindex\b/i.test(x.content??'')),p+' unexpected noindex');
 const missing=[];
 let articles=0;
 for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  const j=JSON.parse(m[1]);
  for(const a of (j['@graph']??[j]).filter(x=>[x?.['@type']].flat().includes('Article'))){
   articles++;
   for(const k of ['datePublished','dateModified']){
    if(a[k]===undefined) missing.push(k);
    else assert.ok(dateOk(a[k]),p+' invalid '+k);
   }
   if(dateOk(a.datePublished)&&dateOk(a.dateModified))assert.ok(a.datePublished<=a.dateModified,p+' date order');
  }
 }
 return {articles,missing};
}
test('Educational sitemap routes have self-canonicals and report unknown dates without guessing',()=>{
 const paths=[...fs.readFileSync(join(site,'sitemap.xml'),'utf8').matchAll(/<loc>https:\/\/landerrio\.com\.br([^<]+)<\/loc>/g)].map(x=>x[1]).filter(p=>educational.test(p)&&!exclude.test(p));
 assert.ok(paths.length>=25,'sitemap editorial coverage');
 assert.equal(new Set(paths).size,paths.length,'duplicate sitemap URL');
 let articleCount=0;
 const unknown=[];
 for(const p of paths){
  const {articles,missing}=verify(fs.readFileSync(join(site,p,'index.html'),'utf8'),p);
  articleCount+=articles;
  if(missing.length)unknown.push({path:p,missing});
 }
 assert.ok(articleCount>=20,'article sample coverage');
 console.log('EDITORIAL_AUDIT '+JSON.stringify({routes:paths.length,articles:articleCount,affected:unknown.length,missingValues:unknown.reduce((n,x)=>n+x.missing.length,0)}));
});
const example='/conteudos/exemplo/';
const extra=d=>'<script type="application/ld+json">'+JSON.stringify({'@type':'Article',...d})+'</script>';
const good='<link rel="canonical" href="'+origin+example+'"><meta property="og:url" content="'+origin+example+'"><h1>Exemplo</h1>';
test('Editorial guard detects five induced regressions',()=>{
 assert.throws(()=>verify(good.replace(example,'/wrong/'),example),/canonical/);
 assert.throws(()=>verify(good+extra({datePublished:'2026-02-30'}),example),/invalid datePublished/);
 assert.throws(()=>verify(good+extra({datePublished:'2026-11-12',dateModified:'2026-11-11'}),example),/date order/);
 assert.throws(()=>verify(good+'<h1>Duplicado</h1>',example),/H1/);
 assert.throws(()=>verify(good+'<meta name="robots" content="noindex">',example),/noindex/);
});
