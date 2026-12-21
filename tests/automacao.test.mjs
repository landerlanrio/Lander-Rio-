import test from 'node:test'
import assert from 'node:assert/strict'
import {collect,runJob,endpoint,pub,KEY} from '../news/edition.mjs'
import {SOURCES,DAY,HOUR} from '../news/rss.mjs'

const epoch=Date.parse('2026-12-20T15:00:00Z'), requestURL='https://test.invalid/api/lander-news'
const names={
 otd:'Atleta brasileiro conquista medalha na prova de atletismo',
 cpp:'Corredores de Portugal participam de corrida na praia',
 fit:'Novas academias são inauguradas no Rio de Janeiro',
 bb:'Campeonato de fisiculturismo reúne equipes do Brasil',
 web:'Maratona na capital muda percurso para os participantes',
 volt:'Athletes participate in strength competition and win medals'
}
function row(s,n,at){
 const path=s.key==='otd'?'/atletismo/':s.key==='bb'?'/fisiculturismo/':'/noticias/'
 return '<item><title>'+names[s.key]+' '+n+'</title><description>'+(s.key==='volt'?'The competition was held in a sports arena this weekend.':'A competição foi realizada em uma arena no fim de semana.')+'</description><dc:creator>Redação</dc:creator><link>https://'+s.host+path+'teste-'+n+'</link><pubDate>'+new Date(at).toUTCString()+'</pubDate></item>'
}
function setup(){
 const x={time:epoch,edition:1,calls:[],ttl:60,bad:new Set(),reads:0,writes:0,tr:0,voltRows:1}
 const clock=()=>x.time
 const store={
  async getWithMetadata(k){assert.equal(k,KEY);x.reads++;return x.data?{data:structuredClone(x.data),etag:String(x.writes)}:null},
  async get(k){return (await this.getWithMetadata(k))?.data||null},
  async setJSON(k,v,o){
   assert.equal(k,KEY)
   if(o.onlyIfNew?!!x.data:o.onlyIfMatch!==String(x.writes))return {modified:false}
   x.data=structuredClone(v);return {modified:true,etag:String(++x.writes)}
  }
 }
 const request=async url=>{
   const s=SOURCES.find(i=>i.url===url)
   assert.ok(s);x.calls.push(s.key)
   if(x.bad.has(s.key))return new Response('falha',{status:502})
   const entries=Array.from({length:s.key==='volt'?x.voltRows:1},(_,i)=>row(s,x.edition+i,x.time-i*1000)).join('')
   return new Response('<rss xmlns:dc="urn:dc"><channel><language>'+(s.key==='volt'?'en-US':'pt-BR')+'</language><ttl>'+x.ttl+'</ttl>'+entries+'</channel></rss>')
 }
 const translator=async line=>{x.tr++;return line.startsWith('The')?'A competição foi realizada em uma arena no fim de semana.':'Atletas vencem torneio de força com levantamento de pesos '+line.split(' ').at(-1)}
 const config={store,clock,request,translator}
 const job=()=>runJob(config)
 const api=()=>endpoint({open:()=>store,clock,job})
 return Object.assign(x,{config,job,api})
}
const get=fn=>fn(new Request(requestURL))
test('20 leitores simultâneos compartilham uma leitura e uma coleta',async()=>{
 const x=setup(),api=x.api()
 const replies=await Promise.all(Array.from({length:20},()=>get(api)))
 assert.ok(replies.every(r=>r.status===200))
 assert.equal(x.calls.length,SOURCES.length);assert.equal(x.writes,2);assert.equal(x.reads,2)
 const payload=await replies[0].json()
 assert.equal(payload.items.length,SOURCES.length)
 assert.ok(!/fingerprint|diagnostics|budget|rejected|lease/.test(JSON.stringify(payload)))
})
test('Bloqueio condicional entre 12 instâncias e leitura de nova instância',async()=>{
 const x=setup()
 await Promise.all(Array.from({length:12},x.job))
 assert.equal(x.calls.length,SOURCES.length);assert.equal(x.writes,2)
 assert.ok(!x.data.lease)
 assert.equal((await get(x.api())).status,200);assert.equal(x.writes,2)
})
test('Agendamento, janela mínima, TTL 120 min e edição atualizada sem alterar URL',async()=>{
 const x=setup();x.ttl=120
 await x.job();x.edition++
 x.time+=54*60000;await x.job();assert.equal(x.writes,2)
 x.time=epoch+HOUR;await x.job();assert.equal(x.calls.length,SOURCES.length)
 assert.ok(x.data.items.every(i=>i.link.endsWith('teste-1')))
 x.time+=HOUR;await x.job();assert.equal(x.calls.length,SOURCES.length*2)
 const view=await (await get(x.api())).json();assert.ok(view.items.every(i=>i.link.endsWith('teste-2')))
 assert.equal(view.checkedAt,x.time)
})
test('Uma fonte indisponível mantém somente a última versão daquela fonte',async()=>{
 const x=setup();await x.job()
 x.time+=HOUR;x.edition++;x.bad.add('web')
 const result=await x.job()
 assert.equal(result.partial,true)
 assert.ok(result.items.find(i=>i.source==='web').link.endsWith('teste-1'))
 assert.ok(result.items.filter(i=>i.source!=='web').every(i=>i.link.endsWith('teste-2')))
})
test('Queda geral, leitura degradada, expiração e recuperação',async()=>{
 const x=setup();await x.job();x.bad=new Set(SOURCES.map(s=>s.key))
 x.time+=HOUR;await x.job()
 const view=await (await get(x.api())).json()
 assert.equal(view.stale,true);assert.equal(view.items.length,SOURCES.length);assert.equal(view.checkedAt,epoch)
 x.time=epoch+2*DAY+1;assert.equal((await get(x.api())).status,503)
 x.bad.clear();x.time+=HOUR;await x.job();assert.equal((await get(x.api())).status,200)
})
test('Sem primeira edição, 503 mesmo quando o armazenamento falha',async()=>{
 const x=setup();x.bad=new Set(SOURCES.map(s=>s.key))
 assert.equal((await get(x.api())).status,503)
 const failed=endpoint({open:()=>{throw Error('indisponível')}})
 assert.equal((await get(failed)).status,503)
})
test('Orçamento de 4000 bytes por 24h e no máximo três pares de tradução por coleta',async()=>{
 const x=setup();x.voltRows=5
 const spent={time:epoch,size:3999}
 const blocked=await collect({...x.config,previous:{budget:[spent]}})
 assert.equal(x.tr,0);assert.ok(!blocked.items.some(i=>i.source==='volt'))
 x.time+=DAY
 const released=await collect({...x.config,previous:blocked})
 assert.equal(x.tr,6);assert.equal(released.budget.length,1);assert.ok(released.budget[0].size<4000)
})
test('Mesmo texto não consome o orçamento de tradução duas vezes',async()=>{
 const x=setup();await x.job();assert.equal(x.tr,2)
 x.time+=HOUR;await x.job();assert.equal(x.tr,2)
 assert.equal(x.data.diagnostics.volt.reused,1)
})
test('Datas futuras ou antigas não deixam o armazenamento',async()=>{
 const x=setup();const state=await x.job();const item=state.items[0]
 for(const date of [epoch+1,epoch-14*DAY-1])assert.equal(pub({...state,items:[{...item,published:date}]},epoch),null)
})
test('Registros com domínio não autorizado no armazenamento são descartados na saída',async()=>{
 const x=setup();await x.job()
 x.data.items[0].link='https://externo.invalid/noticia'
 const response=await get(x.api());assert.doesNotMatch(JSON.stringify(await response.json()),/externo\.invalid/)
})
test('Texto inválido e campos extras do armazenamento não chegam à resposta pública',async()=>{
 const x=setup();await x.job()
 x.data.items[0].title='The world record from another country'
 x.data.items[1].observacaoInterna='reserva-interna'
 const response=await get(x.api());assert.doesNotMatch(JSON.stringify(await response.json()),/world record|reserva-interna/)
})
