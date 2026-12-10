'use strict';
const t=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const get=(p)=>fs.readFileSync(path.join(__dirname,'..','site',p),'utf8');
t('lastmod identifies only the 08 Dec release pages of this indexation pass',()=>{
 const s=get('sitemap.xml'), urls=[...s.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]); assert.equal(urls.length,60); assert.equal(new Set(urls).size,60);
 for (const route of ['enciclopedia/cadernos/imc-e-composicao-corporal/','conteudos/peptideos-o-que-sao/']) assert.ok(s.includes('<loc>https://landerrio.com.br/'+route+'</loc><lastmod>2026-12-08</lastmod>'),route);
 for (const route of ['treino/','dieta/','ferramentas/custo-da-proteina/']) assert.ok(s.includes('<loc>https://landerrio.com.br/'+route+'</loc></url>'), 'No unsupported 08 Dec timestamp on '+route);
 assert.ok(!s.includes('/enciclopedia/guias/endocrino/'));
});
t('indexed diary links to the progress guide without JavaScript',()=>{
 const s=get('conteudos/diario-de-treino-como-registrar/index.html');
 assert.match(s,/<a href="\/conteudos\/acompanhar-progresso-treino\/">Como usar o diário/);
});
