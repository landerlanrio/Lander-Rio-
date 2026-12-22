import {SaxesParser} from 'saxes'
import {franc} from 'franc-min'
import {coverURL} from './covers.mjs'

export const SOURCES=[
 ['otd','Olimpíada Todo Dia','www.olimpiadatododia.com.br','/atletismo/feed/','Atletismo','Brasil'],
 ['cpp','Correr por Prazer','correrporprazer.com','/feed/','Corrida','Mundo'],
 ['volt','Fitness Volt','fitnessvolt.com','/category/news/feed/','Força','Mundo'],
 ['bb','Esportelândia','www.esportelandia.com.br','/category/fisiculturismo/feed/','Força','Brasil'],
 ['web','Webrun','webrun.com.br','/feed/','Corrida','Brasil'],
 ['fit','Fitness Brasil','www.fitnessbrasil.com.br','/feed/','Treino','Brasil'],
].map(([key,name,host,path,topic,region])=>({key,name,host,topic,region,url:'https://'+host+path}))
export const HOUR=3600000, DAY=24*HOUR
const allowedLanguages=['por','eng','spa','ita','fra','deu']
const invalid=/[<>\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufffd]|(?:https?:|www\.|javascript:|mymemory|quota exceeded|translated\.net|language pair|invalid key|used all available)/iu
const restricted=/\b(?:hyrox|anvisa|dinavisa|federal police|polícia federal|apreensão|apreensões|esteroides?|corticoides?|anabolizantes?|ozempic|mounjaro|wegovy|retatrutida|tirzepatida|semaglutida|betting|cassino|apostas?|sorteio|cupom|patrocinado|publieditorial|prescrição|posologia|dosagem|morre|morte|morreu|homicídio|sepultado|doping|desconto|emagrecedor|cura|remédios?|governo)\b|\.gov\b/iu
const english=/\b(?:left.hand(ed)?|right.hand(ed)?|sweeps|defeats|wins|returns|world record|weight loss|the|their|and|from|reveals?|achieves|with|about|without|how|his|her|to|into|out|this|that|they|does|these|shows?|just|should|could|food|workouts?|muscles?|strongest|exercises?|squats?|deadlifts?|losing|bodybuilder|bench press|on|over|after|was|training|during|were|sets|your|para el|las|del|los|entrenamiento|ejercicios)\b/iu
export const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
export function portuguese(txt){
 if(typeof txt!=='string'||invalid.test(txt)||restricted.test(txt)||english.test(txt))return false
 if(/\bvence por \d+ a \d+\b/iu.test(txt))return true
 if(franc(txt,{only:allowedLanguages,minLength:10})==='por')return true
 return /\b(na|no|da|das|do|dos|um|uma|você|aos|com|seu|sua|para|sobre|trein[ao]|ainda|recorde|vence|atleta|atletas|mais|pernas|corrida|maratona|aumenta|revela|exercícios|brasileir[oa])\b/iu.test(txt)&&/[ãçõéêáíúóô]|\b(que|da|do|dos|seus|em|com|na|nas|para|conquista|no|nos|como|treino)\b/iu.test(txt)
}
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',hellip:'…',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”',ndash:'–',mdash:'—'}
const decode=s=>s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi,(m,e)=>{
 if(e[0]!=='#')return entities[e]||m
 const n=e[1]==='x'?parseInt(e.slice(2),16):Number(e.slice(1))
 return n>0&&n<=0x10ffff?String.fromCodePoint(n):''
})
const clean=s=>decode(String(s||'').replace(/<\/?[^>]*>/g,' ')).normalize('NFC').replace(/\s+/g,' ').trim()
export function linked(url,source){
 try{const u=new URL(url);if(u.protocol!=='https:'||u.host!==source.host||u.username||u.password||u.search||u.hash||u.pathname.length<5||u.href.length>480||/[<>\\\s]/.test(url))return ''
 if(source.key==='otd'&&!u.pathname.startsWith('/atletismo/'))return ''
 if(source.key==='bb'&&!u.pathname.startsWith('/fisiculturismo/'))return ''
 return u.href}catch{return ''}
}
function summary(raw){
 const txt=clean(String(raw||'').split(/<\/p>|\n(?:O post|The post)\s/i)[0]).split(/(?:The post |O post |Leia também|Leia mais|\[…\]|\[\.\.\.\])/i)[0].trim()
 const match=txt.match(/^.{15,245}?(?<!\bMr|\bDr|\bProf|\bSr|\bSt|\bSra)[.?!](?=\s|$)/u)
 const line=match?match[0]:txt
 if(!line||line.length>260||line.length<21||line.includes('…')||/\.\.\.$/.test(line))return ''
 return /[.!?]$/.test(line)?line:line+'.'
}
export function parse(xml,source,now){
 const p=new SaxesParser(),stack=[],rows=[],seen=new Set()
 let entry=null,raw='',lang='',ttl=60
 p.on('doctype',()=>{throw Error('DOCTYPE')})
 p.on('opentag',({name,attributes})=>{stack.push(name);if(stack.length>18)throw Error('depth')
  if(stack.join('/')==='rss/channel/item')entry={}
  if(entry&&stack.length===4&&name==='media:thumbnail'&&source.key==='volt')entry.cover=coverURL(attributes.url,source)
  raw=''
 })
 for(const type of ['text','cdata'])p.on(type,c=>{if(raw.length<12000)raw+=c.slice(0,12000-raw.length)})
 p.on('closetag',({name})=>{
  const val=raw.trim()
  if(stack.length===3&&name==='language')lang=val
  if(stack.length===3&&name==='ttl'&&/^\d+$/.test(val))ttl=Math.max(60,Number(val))
  if(entry&&stack.length===4&&['title','description','pubDate','link','dc:creator'].includes(name))entry[name]=val
  if(entry&&name==='item'&&stack.length===3){
   const link=linked(entry.link,source),title=clean(entry.title),published=Date.parse(entry.pubDate),text=summary(entry.description),author=clean(entry['dc:creator']).slice(0,65)
   if(link&&!seen.has(link)&&Number.isFinite(published)&&published<=now&&now-published<=14*DAY&&title.length>=14&&title.length<=175&&
    !invalid.test(title+text+author)&&!restricted.test(title+' '+text)&&!/[\p{L}]{40,}/u.test(title)&&rows.length<24){
    seen.add(link)
    rows.push({link,title,published,description:text,author,source:source.key,...(entry.cover?{cover:entry.cover}:{})})
   }
   entry=null
  }
  stack.pop();raw=''
 })
 p.write(xml).close()
 if(!new RegExp('^'+(source.key==='volt'?'en':'pt')+'(?:-|$)','i').test(lang)||!Number.isSafeInteger(ttl)||ttl>10080)throw Error('channel')
 return {ttl,items:rows.sort((a,b)=>b.published-a.published)}
}
async function body(r,max){
 if(!r.ok||!r.body)throw Error('HTTP '+r.status)
 const chunks=[];let bytes=0
 for await(const part of r.body){bytes+=part.byteLength;if(bytes>max)throw Error('size');chunks.push(part)}
 return Buffer.concat(chunks).toString('utf8')
}
export async function fetchFeed(source,request=fetch,now=Date.now()){
 const r=await request(source.url,{redirect:'error',headers:{accept:'application/rss+xml, application/xml, text/xml'},signal:AbortSignal.timeout(7200)})
 return parse(await body(r,1600000),source,now)
}
function numbers(s){return (s.match(/\d+(?:[.,]\d+)?/g)||[]).map(n=>n.replace(',','.')).sort().join('|')}
export function translated(original,txt){
 if(typeof txt!=='string'||txt.length>Math.min(355,original.length*2.2)||txt.length<original.length*.46||invalid.test(txt)||numbers(original)!==numbers(txt)||normalize(txt)===normalize(original))return false
 if(!portuguese(txt))return false
 if(/\b(?:Mr|Mrs|Ms|Sr|Sra)\.?\s+[A-Z]/.test(txt)&&! /\b(?:Mr|Mrs|Ms|Sr|Sra)\.?\s+[A-Z]/.test(original))return false
 if(/left[ -]handed/i.test(original)&&!/(esquerd|canhot)/i.test(txt))return false
 if(/right[ -]handed/i.test(original)&&!/(direit|destr)/i.test(txt))return false
 const names=original.match(/^(?:[A-Z][\p{Ll}]+) (?:[A-Z][\p{Ll}]+)/u)
 if(names&&!/^(Coach|Former|Legend|Olympia|Strongman|Bodybuilder|Powerlifter|Fitness|World|New) /.test(names[0])&&!normalize(txt).includes(normalize(names[0])))return false
 return true
}
export async function translate(line,request=fetch){
 if(!line||Buffer.byteLength(line)>480)throw Error('length')
 const u=new URL('https://api.mymemory.translated.net/get')
 u.search=new URLSearchParams({q:line,langpair:'en|pt-BR',mt:'1'}).toString()
 const resp=await request(u.href,{redirect:'error',signal:AbortSignal.timeout(12800)})
 const answer=JSON.parse(await body(resp,60000))
 if(answer.quotaFinished||Number(answer.responseStatus)!==200)throw Error('translation provider')
 const text=decode(String(answer.responseData?.translatedText||'')).replace(/na revanche do Left-Handed (East vs West \d+)/gi,'na revanche com o braço esquerdo no $1').replace(/na revanche do Right-Handed (East vs West \d+)/gi,'na revanche com o braço direito no $1').replace(/na revanche do (East vs West \d+) com a mão esquerda/gi,'na revanche com o braço esquerdo no $1').replace(/\s+/g,' ').trim()
 // Preserve city names and reject invented honorary titles.
 const revised=/\bfor Columbus[.!]?$/i.test(line)&&!/\bMr\.?\s+Columbus/i.test(line)
   ?text.replace(/para o (?:Mr|Sr)\.? Columbus(?=[.!]?$)/i,'para a competição em Columbus')
   :text
 if(!translated(line,revised))throw Error('translation rejected')
 return revised.replace('nenhuma oportunidade de vencer um round dele','nenhuma chance de vencer uma rodada').replace(/movimento de varredura da parte interna da coxa/gi,'parte interna da coxa').replace(/treino de "parte interna da coxa"/gi,'treino para a parte interna da coxa')
}
function decorate(a,s){
 const n=normalize(a.title+' '+a.description)
 let category=s.topic,art=0
 if(s.key!=='fit'&&/\b(fruta\w*|proteina\w*|dieta|cafeina|nutricao|alimento\w*|carboidrato\w*|fibras)\b/.test(n)){category='Nutrição';art=3}
 else if(/\b(sono|dormir|insonia)\b/.test(n)){category='Recuperação';art=5}
 else if(s.key==='otd'){art=/\b(medalhas?|ouro|bronze|prata|mundial|titulo)\b/.test(n)?1:4}
 else if(/\b(bicicleta|ciclismo|bike)\b/.test(n)){art=9;category='Ciclismo'}
 else if(/\b(correr|corrida|corredores|maratona|km|meia maratona)\b/.test(n)){category='Corrida';art=/treino|correr|dicas|treinamento/.test(n)?0:7}
 else if(/\b(academias|mercado|rede|negocios|patrocinio|expo)\b/.test(n)){category='Mercado';art=8}
 else if(s.topic==='Força'||/\b(musculacao|forca|halteres|fisiculturismo|dino)\b/.test(n)){category='Força';art=/larratt|wrestling|braco de ferro|queda de braco/.test(n)?2:8}
 else if(s.key==='fit')art=8
 const tags=[s.region]
 if(s.region==='Brasil'&&/\b(dublin|irlanda|londres|chicago|estados unidos|paris|europa|mundial|sul americano|pan americano|toquio|europ[ae]u|madri|alemanha|italia|nova york|japao)\b/.test(n))tags.push('Mundo')
 if(/trein|exercic|halteres|forca|musculac/.test(n))tags.push('Treino')
 return {...a,category,art,tags,publisher:s.name,translated:s.key==='volt'}
}
export function curate(rows,now){
 // A tradução antiga também pode reaparecer pela edição em cache.
 const ordered=rows.map(a=>a?.source==='volt'&&typeof a.description==='string'&&a.link==='https://fitnessvolt.com/nick-walker-slow-leg-workout-for-2027-arnold-classic/'
  ?{...a,description:a.description.replace(/para o (?:Mr|Sr)\.? Columbus(?=[.!]?$)/i,'para a competição em Columbus')}:a).sort((a,b)=>b.published-a.published)
 const titles=new Set(),links=new Set(),items=[]
 for(const a of ordered){
  const s=SOURCES.find(x=>x.key===a.source),title=normalize(a.title)
  if(!s||!linked(a.link,s)||a.published>now||now-a.published>DAY*14||!portuguese(a.title)||!portuguese(a.description)||a.title.length>180||a.description.length>345||links.has(a.link)||titles.has(title)||!a.author&&s.key==='volt')continue
  const words=new Set(title.split(' ').filter(x=>x.length>3))
  if(items.some(i=>{const other=normalize(i.title).split(' ').filter(x=>x.length>3);return other.length>=4&&other.filter(x=>words.has(x)).length>=.8*Math.max(words.size,other.length)}))continue
  items.push(decorate(a,s));titles.add(title);links.add(a.link)
 }
 return items.slice(0,30)
}
