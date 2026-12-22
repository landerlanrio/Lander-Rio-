const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../site');
const routes=['treino','dieta','ferramentas','conteudos/diario-de-treino-como-registrar','conteudos/planejar-compras-refeicoes-semana'];
test('public resource pages retain self-canonical and coherent visible breadcrumbs',()=>{for(const route of routes){const s=fs.readFileSync(path.join(root,route,'index.html'),'utf8');assert.equal((s.match(/<h1[ >]/g)||[]).length,1,route);assert.ok(s.includes('https://landerrio.com.br/'+route+'/'),route);assert.ok(s.includes('aria-label="Navegação estrutural"'));const blocks=[...s.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap(m=>{const x=JSON.parse(m[1]);return x["@graph"]||[x]});const bc=blocks.find(x=>x['@type']==='BreadcrumbList');assert.ok(bc);assert.equal(bc.itemListElement.at(-1).item,'https://landerrio.com.br/'+route+'/');assert.deepEqual(bc.itemListElement.map(x=>x.position),bc.itemListElement.map((x,i)=>i+1));}});
test('public CSV templates are UTF-8, rectangular, blank and free of spreadsheet formulas',()=>{for(const [name,columns,rows] of [['diario-de-treino',10,19],['lista-de-compras-semanal',7,17]]){const b=fs.readFileSync(path.join(root,'recursos',name+'-lander-rio.csv'));assert.equal(b.subarray(0,3).toString('hex'),'efbbbf');const lines=b.toString('utf8').replace(/^\uFEFF/,'').trimEnd().split('\r\n');assert.equal(lines.length,rows);for(const line of lines){const cells=line.split(';');assert.equal(cells.length,columns);for(const cell of cells)assert.ok(!/^[=+@-]/.test(cell));}for(const line of lines.slice(1))assert.equal(line.replaceAll(';',''),'');}});
test('download links resolve locally and do not depend on JavaScript or a lead form',()=>{for(const route of routes.slice(3)){const s=fs.readFileSync(path.join(root,route,'index.html'),'utf8');const links=[...s.matchAll(/<a(?=[^>]*\bdownload\b)[^>]+href="(\/recursos\/[^"]+)"[^>]*>/g)];assert.ok(links.length>=2);for(const link of links)assert.ok(fs.existsSync(path.join(root,link[1])));assert.ok(s.includes('sem cadastro'));assert.ok(s.includes('Exemplo fictício'));assert.ok(s.includes('role="region" tabindex="0"'));}});
test('updated article metadata names real resources and records the actual edit date',()=>{for(const route of routes.slice(3)){const s=fs.readFileSync(path.join(root,route,'index.html'),'utf8');const article=[...s.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap(m=>{const x=JSON.parse(m[1]);return x["@graph"]||[x]}).find(x=>x['@type']==='Article');assert.equal(article.dateModified,'2026-12-18');assert.ok(/planilha|CSV/.test(article.description));assert.ok(s.includes('18/12/2026'));assert.equal(article.author['@type'],'Organization');}});

test('release manifest and ancestry identify the reviewed candidate',()=>{
 const r=JSON.parse(fs.readFileSync(path.join(root,'release.json')));
 assert.equal(r.previous_version,'lander-rio-20261221-supremacy-v1');
 assert.equal(r.previous_release,r.previous_version);
 assert.equal(r.version,'lander-rio-20261222-mensuracao-v1');
 assert.equal(r.release,r.version);
 assert.equal(r.measurement_version,'web-20261222-v4');
 assert.equal(r.manifest,'manifest-local.json');
 assert.equal(r.status,'manual-release');
 assert.equal(r.source_reconciled,true);
 assert.equal(r.historical_source_archive.file_count,339);
 assert.equal(r.historical_source_archive.sha256,'1cdea807f158dd14f808f619648dd817c85794f9c4cd58a2b22ab96d93854574');
 assert.equal(r.production_deploy_at_audit,'6b2a8a3a0d812a444e91a939');
 assert.equal(r.source_base_commit,'c498a31706eb0e0915afbf02031b010b76a3c4c1');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,r.manifest)));
 assert.equal(manifest.version,r.version);
 assert.equal(manifest.source_base_commit,r.source_base_commit);
});

test('channel links and the saved workout do not point to retired accounts',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest-local.json'),'utf8'));
 for(const f of Object.keys(manifest.files).filter(n=>/\.(?:html|js)$/.test(n))){
  const s=fs.readFileSync(path.join(root,f),'utf8');
  assert.doesNotMatch(s,/landerriobrasil|instagram\.com\/lander(?:lan)?\.rio/i,f);
 }
 const summary=fs.readFileSync(path.join(root,'meu-treino/summary.js'));
 assert.match(summary.toString(),/text\('LANDERLAN RIO'/);
 const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
 const app=fs.readFileSync(path.join(root,'meu-treino/app.js'));
 const sw=fs.readFileSync(path.join(root,'meu-treino/sw.js'),'utf8');
 const release=JSON.parse(fs.readFileSync(path.join(root,'release.json')));
 const prefix=hash(app).slice(0,16);
 assert.equal(hash(summary),manifest.files['meu-treino/summary.js']);
 assert.equal(hash(app),manifest.files['meu-treino/app.js']);
 assert.equal(release.diary.cache,prefix);
 assert.ok(sw.includes("const cacheName=prefix+'"+prefix+"'"));
 assert.ok(sw.includes("'summary.js'") && sw.includes("'app.js'"));
});

test('HTML release metadata, cached assets and visit events agree',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest-local.json'),'utf8'));
 const script='assets/measurement-v23-2.js';
 assert.ok(fs.readFileSync(path.join(root,script),'utf8').includes("release:'"+manifest.version+"'"));
 let tagged=0;
 for(const f of Object.keys(manifest.files).filter(n=>n.endsWith('.html'))){
  const html=fs.readFileSync(path.join(root,f),'utf8');
  if(!html.includes('/'+script))continue;
  tagged++;
  assert.ok(html.includes('name="lander-release" content="'+manifest.version+'"'),f);
  for(const asset of [script,'assets/ga4-intent.js','assets/ga4-config.js']){
   assert.ok(html.includes('/'+asset+'?v='+manifest.files[asset].slice(0,12)),f);
  }
 }
 assert.equal(tagged,55);
});
