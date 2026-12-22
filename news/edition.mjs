import {getDeployStore} from '@netlify/blobs'
import {SOURCES,HOUR,DAY,fetchFeed,curate,translate} from './rss.mjs'
import {attachCovers,coverURL,uniqueCovers} from './covers.mjs'
export const KEY='edicao-v1.json'
export const openStore=()=>getDeployStore({name:'lander-news-pt',consistency:'strong'})
const LIMIT=4000
const info=state=>({version:2,language:'pt-BR',checkedAt:state.checkedAt,attemptedAt:state.attemptedAt,items:state.items,feeds:state.feeds||[],partial:!!state.partial})
const signature=a=>JSON.stringify([a.link,a.title,a.description])
export async function collect({previous={},clock=Date.now,request=fetch,translator=translate}={}){
 const started=performance.now()
 const now=clock(),budget=(previous.budget||[]).filter(a=>now-a.time<DAY)
 let used=budget.reduce((a,b)=>a+b.size,0),planned=0
 const rejected=(previous.rejected||[]).filter(a=>a.expires>now)
 const feeds=[],accepted=[],next={},diagnostics={}
 const states=await Promise.all(SOURCES.map(async s=>{
   if(previous.next?.[s.key]>now)return {s,wait:true}
   try{return {s,feed:await fetchFeed(s,request,now)}}catch(err){
    const reason=/^HTTP [45]\d\d$/.test(err?.message)?err.message:
      err?.name==='TimeoutError'?'timeout': ['size','depth','channel','DOCTYPE'].includes(err?.message)?err.message:'network-or-parse'
    return {s,failed:true,reason}
   }
 }))
 const retry=(s,expired=false)=>(previous.items||[]).filter(a=>a.source===s.key&&(!expired||now-(previous.lastOk?.[s.key]||0)<DAY*2))
 const lastOk={...previous.lastOk};let successes=0,partial=false
 for(const {s,feed,failed,wait,reason} of states){
   if(wait||failed){
    partial||=!!failed
    next[s.key]=failed?Math.floor(now/60000)*60000+HOUR:previous.next[s.key]
    accepted.push(...retry(s,true))
    if(wait&&lastOk[s.key]&&now-lastOk[s.key]<2*DAY&&previous.feeds?.includes(s.key))feeds.push(s.key)
    else if(wait)partial=true
    diagnostics[s.key]=failed?{status:'failed',reason}:{status:'cached'}
    continue
   }
   next[s.key]=Math.floor(now/60000)*60000+feed.ttl*60000
   const diag=diagnostics[s.key]={status:'ok',recent:feed.items.length,ttl:feed.ttl}
   if(s.key!=='volt'){
    const valid=curate(feed.items,now)
    if(valid.length){accepted.push(...valid);successes++;lastOk[s.key]=now;feeds.push(s.key)}
    else {partial=true;accepted.push(...retry(s,true))}
    continue
   }
   const reused=retry(s).flatMap(i=>{
    const match=feed.items.find(a=>a.link===i.link&&signature(a)===i.fingerprint)
    return !match?[]:[match.cover?{...i,cover:match.cover}:i]
   })
   const tasks=[]
   for(const a of feed.items){
    if(!a.author||!a.description||reused.some(x=>x.link===a.link)||rejected.some(x=>x.signature===signature(a)))continue
    const size=Buffer.byteLength(a.title)+Buffer.byteLength(a.description)
    if(used+size>LIMIT||tasks.length>=3)continue
    used+=size;planned+=size
    tasks.push((async()=>{
     try{
      const [title,description]=await Promise.all([translator(a.title,request),translator(a.description,request)])
      const row={...a,title,description,fingerprint:signature(a)}
      if(!curate([row],now).length)throw Error('filtered')
      return row
     }catch(e){
      rejected.push({signature:signature(a),expires:now+(e.message==='translation rejected'?DAY:3*HOUR)})
      return null
     }
    })())
   }
   const translated=(await Promise.all(tasks)).filter(Boolean)
   const valid=[...translated,...reused]
   diag.translated=translated.length;diag.reused=reused.length;diag.rejected=tasks.length-translated.length
   if(valid.length){accepted.push(...valid);successes++;lastOk[s.key]=now;feeds.push(s.key)}
   else {partial=true;accepted.push(...retry(s,true))}
 }
 if(planned)budget.push({time:now,size:planned})
 const items=curate(accepted,now)
 await attachCovers(items,previous.items||[],SOURCES,request,22000-(performance.now()-started))
 uniqueCovers(items)
 diagnostics.covers={available:items.filter(a=>a.cover).length,total:items.length}
 return {items,feeds,next,rejected:rejected.slice(-30),budget,lastOk,partial,checkedAt:successes&&items.length?now:previous.checkedAt||0,attemptedAt:now,diagnostics}
}
export function pub(state,now=Date.now()){
 const items=Array.isArray(state?.items)?state.items:[]
 if(!Number.isSafeInteger(state?.checkedAt)||state.checkedAt>now+60000||!items.length||now-state.checkedAt>2*DAY)return null
 const payload=info(state)
 payload.stale=state.checkedAt<state.attemptedAt||now-state.checkedAt>2*HOUR
 payload.attemptedAt=Number.isSafeInteger(state.attemptedAt)?state.attemptedAt:state.checkedAt
 payload.feeds=SOURCES.map(s=>s.key).filter(k=>Array.isArray(state.feeds)&&state.feeds.includes(k))
 if(payload.feeds.length<SOURCES.length)payload.partial=true
 const validated=items.filter(a=>a&&typeof a==='object'&&Number.isSafeInteger(a.published)&&
   typeof a.link==='string'&&typeof a.source==='string'&&typeof a.title==='string'&&a.title.length>=14&&
   typeof a.description==='string'&&a.description.length>12&&typeof a.author==='string'&&a.author.length<=65&&!/[<>\u0000-\u001f]/.test(a.author))
 payload.items=uniqueCovers(curate(validated.map(({link,title,description,source,published,author,cover})=>{
  const image=coverURL(cover,SOURCES.find(s=>s.key===source))
  return {link,title,description,source,published,author,...(image?{cover:image}:{})}
 }),now))
 return payload.items.length?payload:null
}
// A conditional write makes simultaneous invocations share a single collection.
export async function runJob({store=openStore(),clock=Date.now,...options}={}){
 const now=clock(),read=await store.getWithMetadata(KEY,{type:'json',consistency:'strong'})
 const old=read?.data||{}
 if(old.lease>now||(old.attemptedAt&&now-old.attemptedAt<55*60000))return old
 const lock=await store.setJSON(KEY,{...old,lease:now+90000},read?{onlyIfMatch:read.etag}:{onlyIfNew:true})
 if(!lock.modified)return old
 const generation=await collect({previous:old,clock,...options})
 const saved=await store.setJSON(KEY,generation,{onlyIfMatch:lock.etag})
 if(!saved.modified)throw Error('A edição mudou durante a coleta.')
 return generation
}
export function endpoint({open=openStore,clock=Date.now,job=runJob}={}){
 let pending
 async function load(){
  const cache=open(),now=clock(),value=await cache.get(KEY,{type:'json',consistency:'strong'})
  // Bootstrap on the first access or recover an overdue schedule.
  if(!value?.attemptedAt||now-value.attemptedAt>2*HOUR){
    try{return await job({store:cache,clock})}catch{return value}
  }
  return value
 }
 return async req=>{
  if(req.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}})
  if(new URL(req.url).search)return new Response(null,{status:400})
  pending??=load().catch(()=>null).finally(()=>{pending=null})
  const view=pub(await pending,clock())
  const headers={'Content-Language':'pt-BR','Cache-Control':'public, max-age=20','Netlify-CDN-Cache-Control':'public, durable, s-maxage='+(view?120:20),'X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}
  return Response.json(view||{language:'pt-BR',stale:true,items:[]},{status:view?200:503,headers})
 }
}
