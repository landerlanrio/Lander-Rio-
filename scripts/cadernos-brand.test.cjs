'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const css = readFileSync(join(__dirname, '../site/enciclopedia/cadernos/cadernos.css'), 'utf8');
function luma(hex) {
 const v = hex.match(/../g).map(s=>parseInt(s,16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
 return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];
}
function contrast(a,b) {
 let x=luma(a),y=luma(b);
 return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
}
test('Cadernos uses the approved palette and removes its former lime accent', () => {
 assert.match(css,/:root\{[^}]*background:#101011;color:#f5f1e8;--muted:#a6a39b;[^}]*--accent:#d6a84a;--paper:#191817/);
 assert.doesNotMatch(css,/#d7f763/i);
});
test('Editorial background, text and focus pairs meet 4.5:1', () => {
 for(const pair of [['d6a84a','101011'],['d6a84a','191817'],['a6a39b','191817'],['f5f1e8','101011']]) {
  assert.ok(contrast(...pair)>=4.5,pair.join('/'));
 }
});
test('Keyboard skip link still enters view and focused links preserve a visible outline', () => {
 assert.match(css,/\.skip:focus\{top:\.25rem;color:#101011\}/);
 assert.match(css,/a:focus-visible\{outline:3px solid var\(--accent\);outline-offset:4px\}/);
 assert.match(css,/@media print\{html,body\{color:#111;background:white\}/);
});

test('Institutional and educational wordmarks derive their accessible name from visible text', () => {
 for (const route of ['sobre','treino','dieta','ferramentas']) {
  const page = readFileSync(join(__dirname,'../site',route,'index.html'),'utf8');
  const links = [...page.matchAll(/<a\b[^>]*class="lr-wordmark"[^>]*href="\/"[^>]*>([\s\S]*?)<\/a>/gi)];
  assert.equal(links.length,2,route);
  for (const [full,text] of links) {
   assert.doesNotMatch(full.split('>')[0],/aria-label(?:ledby)?=/i,route);
   const rendered = text.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
   assert.match(rendered,/LANDERLAN RIO TUDO PARA PERFORMANCE/i,route);
  }
 }
});
