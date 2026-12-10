'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.join(__dirname, '../site');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const legacy = /\bLANDER(?:\.? |%20|<span>\.)RIO\b|LANDER<span>\.<\/span>/i;
const pages = fs.readdirSync(root, { recursive:true }).filter(p=>p.endsWith('.html'));
test('Every HTML route uses the current editorial identity, including WhatsApp text and accessible names',()=>{
 assert.ok(pages.length >= 107);
 assert.deepEqual(pages.filter(p=>legacy.test(read(p))),[]);
});
test('All cache-busted measurement references resolve to the reviewed bytes',()=>{
 const hash = crypto.createHash('sha256').update(read('assets/measurement-v23-2.js')).digest('hex').slice(0,12);
 const refs = pages.flatMap(p=>[...read(p).matchAll(/src="\/assets\/measurement-v23-2\.js([^"]*)"/g)].map(m=>m[1]));
 assert.ok(refs.length>=51);
 assert.deepEqual([...new Set(refs)],['?v='+hash]);
});
test('Brand profiles and long-form material keep gold accents on dark backdrops',()=>{
 for (const file of ['brand-universe-rc8','diamond-editorial-rc14','experience-rc9']) {
  const css=read('assets/'+file+'.css');
  assert.ok(!/#d3ed8c/i.test(css),file);
  assert.ok(/#d6a84a/i.test(css),file);
 }
});
test('Independent brand profiles link to methodology, without a commercial handoff',()=>{
 for(const slug of ['landerlan','landerlan-gold']){
  const html = read('marcas/'+slug+'/index.html');
  assert.ok(html.includes('href="/enciclopedia/metodologia/"'));
  assert.ok(!/wa\.me\/|web\.whatsapp\.com/.test(html));
 }
});
test('Rest guide provides an ungated diary and a separate planner with a disclosed registration step',()=>{
 const html=read('conteudos/descanso-entre-series-hipertrofia/index.html');
 assert.ok(html.includes('href="/recursos/diario-de-treino-lander-rio.csv" download'));
 assert.ok(html.includes('href="/treino/"'));
 assert.ok(html.includes('sem cadastro') && html.includes('cadastro para ver o resultado'));
});
