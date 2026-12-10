'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=x=>fs.readFileSync(path.join(root,x),'utf8');
const pages=['index.html','atacado/index.html','varejo/index.html','contato/index.html','perguntas-frequentes/index.html','sobre/index.html','autenticidade/index.html'];
test('approved Landerlan Rio identity on conversion and trust routes',()=>{
 for(const p of pages){const html=read('site/'+p);
  assert.match(html,/LANDERLAN RIO/i,p);assert.doesNotMatch(html,/LANDER RIO/,p);
  if (p === 'index.html') {
   assert.match(html, /href="\/assets\/home\/flagship-2026\.css\?v=[\da-f]+"/);
   assert.doesNotMatch(html, /href="\/assets\/landerlan-cro\.css/);
   const homepageStyles = read('site/assets/home/flagship-2026.css');
   assert.ok(homepageStyles.trimEnd().endsWith(read('site/assets/landerlan-cro.css').trimEnd()));
  } else if (p === 'contato/index.html') {
   assert.match(html, /href="\/assets\/contact-page\.css\?v=[a-f0-9]{12}"/);
   assert.equal((html.match(/rel="stylesheet"/g)||[]).length,1);
   assert.ok(read('site/assets/contact-page.css').trimEnd().endsWith(read('site/assets/landerlan-cro.css').trimEnd()));
   require('node:child_process').execFileSync('python3', [path.join(__dirname, 'build_contact_css.py'), '--check']);
  } else {
   assert.match(html, /\/assets\/landerlan-cro\.css\?v=20261205/, p);
  }
  assert.match(html,/href="https:\/\/landerrio\.com\.br\//,p);
 }
});
test('WhatsApp destination, relevant prefill, and email fallback',()=>{
 for(const p of ['index.html','atacado/index.html','varejo/index.html','contato/index.html']){
  const html=read('site/'+p);
  const targets=[...html.matchAll(/href="(https:\/\/wa\.me\/5521920043538\?text=[^"]+)"/g)];
  assert.ok(targets.length>=1,p+' no WhatsApp handoff');
  assert.ok(targets.every(t=>decodeURIComponent(t[1]).includes('LANDERLAN RIO')),p);
  assert.match(html,/data-wa/,p);
 }
 assert.match(read('site/atacado/index.html'),/data-commercial-request/);
 assert.match(read('site/varejo/index.html'),/data-commercial-request/);
});
test('existing consent-based click event remains distinct from real leads',()=>{
 const measure=read('site/assets/measurement-v23-2.js');
 assert.match(measure,/whatsapp_open_click/);
 assert.match(measure,/function push\(event,p=/);
 assert.match(measure,/if\(!hasConsent\(\)/);
 for(const js of ['commerce-v21.js','commerce-v23-1.js']){const code=read('site/assets/'+js);
  assert.match(code,/whatsapp_open_click/);
  assert.match(code,/Vim pelo site da LANDERLAN RIO/);
 }
});
