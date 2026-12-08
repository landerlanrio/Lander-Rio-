'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const base=join(__dirname,'../site');
test('Contents hub preloads only the three above-fold same-origin fonts on desktop',()=>{
 const s=fs.readFileSync(join(base,'conteudos/index.html'),'utf8');
 const links=[...s.matchAll(/<link rel="preload" href="(\/assets\/fonts-rc6\/[^"]+)" as="font" type="font\/woff2" crossorigin media="\(min-width: 901px\)">/g)];
 assert.equal(links.length,3);
 assert.equal([...s.matchAll(/as="font"/g)].length,3);
 assert.ok(links.every(x=>x.index<s.indexOf('/assets/reference-fonts-rc6.css')));
 for(const x of links)assert.ok(fs.statSync(join(base,x[1])).size>0);
});
