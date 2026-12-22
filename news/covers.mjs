// A capa é opcional. Usar apenas o destaque que a própria publicação vinculou
// à notícia. Nunca selecionar fotos do corpo, recomendações ou imagens do canal.
const generic=/(?:^|[\W_])(?:logo(?:tipo)?|placeholder|default|sem[-_]?(?:imagem|foto)|no[-_]?(?:image|photo)|favicon|avatar|banner|spacer|pixel|fallback|branco|generica?)(?:[\W_]|$)/i
const upload=/^\/wp-content\/uploads\/20\d\d\/(?:0[1-9]|1[0-2])\/([\p{L}\p{M}\d._()-]+\.(?:jpe?g|webp|png|avif))$/iu
// O Thumbor da Esportelândia só é aceito para a própria biblioteca editorial.
const thumbor=/^\/thumbor\/[\w=-]{16,80}\/1200x675\/smart\/filters:format\(webp\)\/https%3A%2F%2Fmedia\.esportelandia\.com\.br%2Fmain%2F20\d\d%2F(?:0[1-9]|1[0-2])%2F([\w.-]+\.(?:jpe?g|webp|png|avif))$/i
export function coverURL(raw,source){
 if(!source||typeof raw!=='string'||raw.length>650||!raw.startsWith('https://'+source.host+'/')||/[\s\\<>"'?#\u0000-\u001f]/u.test(raw))return ''
 try{
  const u=new URL(raw)
  if(u.origin!=='https://'+source.host||u.username||u.password||u.href.length>650)return ''
  const match=source.key==='bb'?thumbor.exec(u.pathname):
   !/%(?:2f|5c|25)/i.test(u.pathname)&&upload.exec(decodeURIComponent(u.pathname))
  return match&&!generic.test(match[1])&&!match[1].includes('..')?u.href:''
 }catch{return ''}
}

function attributes(tag){
 const values=Object.create(null)
 for(const m of tag.matchAll(/\s([\w:-]+)\s*=\s*(["'])(.*?)\2/gs))values[m[1].toLowerCase()]=m[3]
 return values
}
const large=(w,h)=>(!w||Number(w)>=400)&&(!h||Number(h)>=210)
export function articleCover(html,link,source){
 const text=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
 const head=text.split(/<\/head\s*>|<body\b/i,1)[0]
 let canonical=''
 const meta=Object.create(null)
 for(const [tag] of head.matchAll(/<(?:link|meta)\s[^>]{1,4096}>/gi)){
  const a=attributes(tag)
  if(a.rel==='canonical')canonical=a.href
  if(a.property?.startsWith('og:'))meta[a.property]??=a.content
 }
 if(canonical!==link)return ''
 if(source.key==='bb'){
  const figure=text.match(/<figure\s[^>]{0,512}class=["']post-thumbnail["'][^>]*>([\s\S]{1,4096}?)<\/figure>/i)
  if(!figure)return ''
  const img=attributes(figure[1].match(/<img\s[^>]{1,3072}>/i)?.[0]||'')
  return img.fetchpriority==='high'&&large(img.width,img.height)?coverURL(img.src,source):''
 }
 if(meta['og:type']!=='article'||!large(meta['og:image:width'],meta['og:image:height']))return ''
 return coverURL(meta['og:image'],source)
}

// Ler somente o início da página. Não baixar as fotos, enviar cookies ou seguir redirecionamentos.
async function fromPage(link,source,request,deadline){
 const signal=AbortSignal.any([deadline,AbortSignal.timeout(2600)])
 const response=await request(link,{method:'GET',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',headers:{accept:'text/html'},signal})
 if(response.status!==200||response.redirected||!/^text\/html\b/i.test(response.headers.get('content-type')||'')||!response.body){
  await response.body?.cancel()
  return ''
 }
 const max=source.key==='volt'?245760:65536
 const chunks=[]
 let size=0
 for await(const chunk of response.body){
  const part=chunk.subarray(0,max-size)
  chunks.push(part);size+=part.length
  if(size===max||source.key!=='bb'&&size>=16384&&source.key!=='volt'&&Buffer.concat(chunks).includes('</head>'))break
 }
 return articleCover(Buffer.concat(chunks).toString('utf8'),link,source)
}

// Limitar a concorrência global e por veículo. O prazo é compartilhado com
// a coleta e tradução. Uma falha individual preserva o cartão de texto.
export async function attachCovers(items,previous,sources,request,budgetMs){
 const old=new Map(previous.map(a=>[a.link,a]))
 const pending=[],busy=new Map()
 for(const item of items){
  const source=sources.find(s=>s.key===item.source)
  const prior=old.get(item.link)
  const cover=coverURL(item.cover,source)||coverURL(prior?.cover,source)
  if(cover){item.cover=cover;continue}
  delete item.cover
  if(source&&item.link.startsWith('https://'+source.host+'/')&&pending.length<30)pending.push({source,item})
 }
 if(!pending.length||budgetMs<=0)return
 const deadline=AbortSignal.timeout(Math.min(5800,Math.floor(budgetMs)))
 async function worker(){
  while(!deadline.aborted&&pending.length){
   const i=pending.findIndex(({source})=>(busy.get(source.key)||0)<2)
   if(i<0)return
   const [{source,item}]=pending.splice(i,1)
   busy.set(source.key,(busy.get(source.key)||0)+1)
   try{
    const cover=await fromPage(item.link,source,request,deadline)
    if(cover)item.cover=cover
   }catch{/* A notícia funciona sem imagem. */}
   finally{busy.set(source.key,busy.get(source.key)-1)}
  }
 }
 await Promise.all(Array.from({length:4},worker))
}

export function uniqueCovers(items){
 const seen=new Set(),duplicates=new Set()
 for(const item of items)if(item.cover){
  if(seen.has(item.cover))duplicates.add(item.cover)
  seen.add(item.cover)
 }
 for(const item of items)if(duplicates.has(item.cover))delete item.cover
 return items
}
