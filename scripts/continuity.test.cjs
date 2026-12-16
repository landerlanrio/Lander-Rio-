const {readFileSync,statSync} = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const root=path.resolve(__dirname,'../site');
const read=file=>readFileSync(path.join(root,file),'utf8');
test('old URLs have a single permanent redirect to an existing local file',()=>{
 const rules=read('_redirects').split('\n').map(r=>r.trim().split(/\s+/));
 for(const [from,to] of [['/apple-touch-icon-precomposed.png','/apple-touch-icon.png'],['/assets/lander-rio-logo-v13-3.webp','/assets/home/emblema.webp'],['/minha-performance/','/meu-treino/']]){
  assert.deepEqual(rules.filter(([route])=>route===from),[[from,to,'301']]);
  assert.ok(statSync(path.join(root,to,to.endsWith('/')?'index.html':'')).isFile());
 }
 assert.deepEqual(rules.filter(r=>r[0]==='/api/instagram/latest'),[['/api/instagram/latest','/404.html','404!']]);
});
for (const profile of ['atacado','varejo']) test('manual recovery keeps form values private on '+profile,()=>{
 const markup=read(profile+'/index.html');
 const block=markup.match(/<div data-request-help hidden>(.*?)<\/div>/s)[1];
 const url=new URL(block.match(/href="([^"]+)"/)[1]);
 assert.equal(url.origin+url.pathname,'https://wa.me/5521920043538');
 assert.deepEqual([...url.searchParams.keys()],['text']);
 assert.equal(url.searchParams.get('text'),'Olá! Podem conferir se minha solicitação de '+profile+' foi recebida pela LANDERLAN RIO?');
 assert.match(block,/rel="noopener noreferrer"/);
 assert.doesNotMatch(block,/data-dynamic-wa/);
 assert.equal((markup.match(/data-request-help/g)||[]).length,1);
});
