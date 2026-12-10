'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const site = path.join(__dirname, '../site');
const read = p => fs.readFileSync(path.join(site, p), 'utf8');
const held = fs.readdirSync(path.join(site, 'enciclopedia/substancias'), {withFileTypes:true})
 .filter(x => x.isDirectory()).map(x => 'enciclopedia/substancias/'+x.name+'/index.html');
test('Review-only entries keep routes and citations without numerical regimens or sales navigation', () => {
 assert.equal(held.length,35);
 const sitemap=read('sitemap.xml');
 for (const p of held) {
  const s=read(p);
  assert.ok(s.includes('name="robots" content="noindex,follow"'),p);
  assert.ok(!sitemap.includes('/'+p.replace(/index\.html$/,'')),p);
  assert.ok(!/\d+\s*(?:mg|mcg|µg|μg|ui|ug)\b|sport-data-number|doses publicadas/i.test(s),p);
  for (const id of ['dosagens','riscos','evidencia']) assert.ok(s.includes('id="'+id+'"'),p);
  assert.ok(s.includes('em revisão clínica'),p);
 }
});
test('Institutional and scientific pages omit direct game markup and commercial navigation in the held collection', () => {
 for (const p of [...held,'enciclopedia/metodologia/index.html']) {
  assert.ok(!/href=["'](?:\/(?:atacado|varejo|marcas)\/|https:\/\/(?:wa\.me|api\.whatsapp\.com))/i.test(read(p)),p);
 }
 for (const p of [...held,'privacidade.html','politica-editorial/index.html','conteudos/index.html','conteudos/peptideos-o-que-sao/index.html']) {
  assert.ok(!/lr-snake-rush-entry|snake_rush|resilient-choux-922d9c/.test(read(p)),p);
 }
});
