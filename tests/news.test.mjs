import test from 'node:test'
import assert from 'node:assert/strict'
import {getDeployStore} from '@netlify/blobs'
import {SOURCES,parse,curate,linked,translated,portuguese,translate,fetchFeed} from '../news/rss.mjs'
import {KEY,runJob,endpoint} from '../news/edition.mjs'
import {config as schedule} from '../netlify/functions/lander-news-refresh.mjs'
import {config as publicRoute} from '../netlify/functions/lander-news.mjs'
const now=Date.parse('2026-12-20T19:00:00Z'),source=SOURCES.find(s=>s.key==='fit')
const page='https://www.fitnessbrasil.com.br/noticias/treino-de-forca/'
const one=(title='Novos estudos sobre o treino de força nas academias',link=page,day=now,description='O levantamento reuniu atletas e treinadores da cidade de São Paulo.')=>'<item><title>'+title+'</title><link>'+link+'</link><description><![CDATA['+description+']]></description><pubDate>'+new Date(day).toUTCString()+'</pubDate></item>'
const doc=(items,lang='pt-BR')=>'<rss><channel><language>'+lang+'</language>'+items+'</channel></rss>'
const get=async(method='GET',param='')=>endpoint({open:()=>{throw Error('offline')}})(new Request('https://example.test/api/lander-news'+param,{method}))
test('Agenda horária e rota pública de leitura',async()=>{
 assert.equal(schedule.schedule,'17 * * * *');assert.deepEqual(publicRoute,{path:'/api/lander-news',method:['GET']})
 assert.equal((await get('POST')).status,405);assert.equal((await get('GET','?origem=fora')).status,400)
})
test('Português, entidades e remoção do rodapé',()=>{
 const parsed=parse(doc(one('Academias e atletas do Brasil &amp; corrida de rua',page,now,'<p>Novas provas de corrida estão previstas para janeiro.</p><p>The post go here</p>')),source,now)
 const item=curate(parsed.items,now)[0]
 assert.match(item.title,/ & /);assert.match(item.description,/janeiro\.$/);assert.doesNotMatch(item.description,/The post/)
})
test('Rejeita fonte, idioma, datas e XML inválidos',()=>{
 assert.throws(()=>parse('<!DOCTYPE root>'+doc(one()),source,now));assert.throws(()=>parse('<rss>',source,now))
 assert.throws(()=>parse(doc(one(),'en'),source,now));assert.equal(parse(doc(one(undefined,page,now+100000)),source,now).items.length,0)
 for(const u of ['javascript:alert(1)','https://www.fitnessbrasil.com.br.exemplo.invalid/x.php','https://contato@www.fitnessbrasil.com.br/feed/','http://www.fitnessbrasil.com.br/teste/'])assert.equal(linked(u,source),'')
})
test('Não repete URL ou título',()=>{
 assert.equal(curate(parse(doc(one()+one()+one(undefined,page+'2')),source,now).items,now).length,1)
})
test('Rejeita XML excessivo e falha HTTP',async()=>{
 await assert.rejects(fetchFeed(source,async()=>new Response('x'.repeat(1600001)),now))
 await assert.rejects(fetchFeed(source,async()=>new Response('',{status:400}),now))
})
test('Bloqueia notícia em inglês ou com texto perigoso',()=>{
 for(const t of ['The best exercises for the legs','Treino de pernas with the best coach','<script>alert(1)</script>','MyMemory quota exceeded','Notícia de competição de HYROX na cidade'])assert.equal(portuguese(t),false)
})
test('Recusa ano, placar, unidade numérica e nome divergentes',()=>{
 assert.ok(!translated('Emmanuel Olatunji sets world record in 2026','Emmanuel Olatunji estabelece recorde mundial em 2024'))
 assert.ok(!translated('Devon Larratt wins by 4-0','Devon Larratt vence por 4 a 1'))
 assert.ok(!translated('Devon Larratt wins by 4-0','Pedro José vence por 4 a 0'))
 assert.ok(!translated('Athletes lift 381.5 kg','Atletas levantam 318,5 kg'))
 assert.ok(translated('Devon Larratt wins by 4-0','Devon Larratt vence por 4 a 0'))
})
test('Recusa mensagens de cota, respostas inalteradas e sem tradução',async()=>{
 const original='The athletes won the world championship'
 for(const res of [{quotaFinished:true,responseStatus:200,responseData:{translatedText:'Os atletas venceram o campeonato mundial'}},{responseStatus:200,responseData:{translatedText:original}},{responseStatus:200,responseData:{}}])await assert.rejects(translate(original,async()=>Response.json(res)))
})
test('SDK de armazenamento com transporte em memória e sem rede',async()=>{
 let value,seq=0
 const store=getDeployStore({name:'noticias-teste',region:'us-east-2',deployID:'1234567890abcdef12345678',siteID:'local',token:'simulado',edgeURL:'https://cache.invalid',uncachedEdgeURL:'https://local.invalid',consistency:'strong',fetch:async(url,opts)=>{
  const headers=new Headers(opts.headers)
  if(opts.method.toUpperCase()==='PUT'){
   if(!seq)assert.equal(headers.get('if-none-match'),'*')
   else assert.equal(headers.get('if-match'),String(seq))
   value=await new Response(opts.body).text();seq++
   return new Response('',{status:200,headers:{etag:String(seq)}})
  }
  if(!value)return new Response('',{status:404})
  return new Response(value,{headers:{etag:String(seq)}})
 }})
 await runJob({store,clock:()=>now,request:async u=>u===source.url?new Response(doc(one())):new Response('',{status:503})})
 const stored=await store.getWithMetadata(KEY,{type:'json'})
 assert.equal(stored.data.items[0].link,page);assert.equal(seq,2)
})

test('Columbus é a cidade e o título de outra competição é preservado',async()=>{
 const provider=async()=>Response.json({responseStatus:200,responseData:{translatedText:'Walker treinou as pernas para o Mr. Columbus.'}})
 const summary=await translate('Walker finished the eight-exercise workout with monstrous legs for Columbus.',provider)
 assert.match(summary,/competição em Columbus\.$/)
 assert.doesNotMatch(summary,/Mr\./)
 assert.equal(translated('Athletes travel to Columbus','Atletas viajam para o Mr. Columbus'),false)
 assert.equal(translated('The athletes compete in Mr. Olympia','Os atletas competem no Mr. Olympia'),true)
})
test('Falha por fonte sem dados pessoais e sem perder a próxima janela por segundos',async()=>{
 const {collect}=await import('../news/edition.mjs')
 const now=Date.parse('2026-12-20T22:17:10Z')
 const result=await collect({clock:()=>now,request:async()=>new Response('privado',{status:503})})
 assert.deepEqual(result.diagnostics.web,{status:'failed',reason:'HTTP 503'})
 assert.equal(result.next.web,Date.parse('2026-12-20T23:17:00Z'))
 assert.ok(!JSON.stringify(result).includes('privado'))
})
