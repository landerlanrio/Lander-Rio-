window.LR_PUBLIC_ANALYTICS_TOKEN='phc_w67bCNxbz4BhPM23ZKmkHQbxzCYL5kiqTUTbhX2Eq3Du';
/* Minimal, consent-based event transport. No autocapture, session replay or advertising. */
(()=>{'use strict';
// A second inclusion must not repeat the initial visit or install a second listener.
if(window.LanderMeasurement)return;
const productionHost='landerrio.com.br';
const KEY='lr_measurement_consent_v20',SID='lr_measurement_session_v20',ATTR='lr_attribution_v20';
const allowed=new Set(['site_visit','cta_interaction','profile_selected','whatsapp_open_click','utility_started','utility_result_displayed','utility_registration_confirmed','commercial_request_saved','guide_share','rox_opened','rox_response','web_vital','hero_view','wholesale_selected','retail_selected','brand_interaction']);
const pages={'/':'home','/atacado/':'wholesale','/varejo/':'retail','/contato/':'contact','/business-desk/':'business','/entregas/':'delivery','/perguntas-frequentes/':'faq','/sobre/':'about'};
Object.assign(pages,{'/ferramentas/':'tools','/ferramentas/ficha-de-treino-pdf/':'training_sheet','/treino/':'training','/dieta/':'nutrition','/conteudos/':'content'});
// Only reviewed public paths can appear on a native pageview. Never use location.href.
const guideSlugs={
 'seo-01':'como-organizar-semana-treino','seo-02':'diario-de-treino-como-registrar',
 'seo-03':'rir-o-que-significa','seo-04':'academia-lotada-organizar-treino',
 'seo-05':'planejar-compras-refeicoes-semana','seo-06':'alimento-cru-cozido-registro',
 'seo-07':'como-ler-ficha-treino','seo-08':'acompanhar-progresso-treino',
 'seo-15':'descanso-entre-series-hipertrofia',
 'seo-16':'calistenia-rio-de-janeiro'
};
const path=location.pathname,guideId=document.body.dataset.guide;
const guidePath=Object.prototype.hasOwnProperty.call(guideSlugs,guideId)?'/conteudos/'+guideSlugs[guideId]+'/':null;
const page=Object.prototype.hasOwnProperty.call(pages,path)?pages[path]:(guidePath&&path===guidePath?'guide':null),sensitive=!page,toolPage=['training','nutrition'].includes(page);
const educational=toolPage||page==='training_sheet';
const toolMilestones=new Set(['utility_started','utility_result_displayed','utility_registration_confirmed']);
const recorded=new Set();
let subscriber=null,offline=[];
let consent=null,session=null,events=[],preferenceTrigger=null;
const get=(store,k)=>{try{return window[store].getItem(k)}catch{return null}};const set=(store,k,v)=>{try{window[store].setItem(k,v)}catch{}};const remove=(store,k)=>{try{window[store].removeItem(k)}catch{}};
const validConsent=value=>['granted','denied'].includes(value)?value:null;
const WEB_SESSION='lr_ph_session_v1', VERSION='web-20261222-v4';
const IDLE=30*60*1000, MAX_AGE=24*60*60*1000;
let webSession=null;
function clearContactReferences(){
 // A previously clicked link can be copied or opened without another click.
 for(const link of document.querySelectorAll?.('a[data-wa],a[data-wa-web]')||[]){
  let url;
  try{url=new URL(link.href);}catch{continue;}
  if(url.origin!=='https://wa.me'&&url.origin!=='https://web.whatsapp.com')continue;
  const text=url.searchParams.get('text')||'';
  const clean=text.replace(/\nRef\. LR-[A-Z0-9]{1,12}$/,'');
  if(clean!==text){url.searchParams.set('text',clean);link.href=url.href;}
 }
}
// The privacy page and most guides do not load commercial-request.js.
// Preserve only the operational paths used by the form, even if consent is
// revoked here and later restored before the next commercial page.
function clearCampaign(){
 const key='lr_commercial_origin_v1',raw=get('sessionStorage',key);
 if(!raw)return;
 remove('sessionStorage',key);
 try{
  const {entry_path,page_path}=JSON.parse(raw);
  const paths=['/','/atacado/','/varejo/','/contato/','/marcas/'];
  if(paths.includes(entry_path)&&paths.includes(page_path))
   set('sessionStorage',key,JSON.stringify({entry_path,page_path}));
 }catch{}
}
function clearMeasurementSession(){
 offline=[];
 // Remove both domain and host-only GA cookies, including on the privacy page.
 if(location.hostname===productionHost){
  try{
   for(const key of ['_ga','_ga_C3HWDYKEJK']){
    if(!document.cookie.split(';').some(part=>part.trim().startsWith(key+'=')))continue;
    for(const domain of ['','; Domain='+productionHost])
     document.cookie=key+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'+domain;
   }
  }catch{}
 }
 webSession=null;
 remove('sessionStorage',WEB_SESSION);
 session=null;
 remove('sessionStorage',SID);
 remove('sessionStorage',ATTR);
 clearCampaign();
 clearContactReferences();
}
const DENIED='lr_measurement_denied_v1';
function storedChoice(){
 return get('sessionStorage',DENIED)==='1'?'denied':validConsent(get('localStorage',KEY));
}
consent=storedChoice();
// Another tab may have revoked consent while this document was closed.
if(consent!=='granted')clearMeasurementSession();
const hasConsent=()=>location.pathname===path&&consent==='granted'&&storedChoice()==='granted';
function identity(){if(!session){const saved=get('sessionStorage',SID);
 // Only reuse identifiers generated by crypto.randomUUID. Storage is untrusted.
 if(typeof saved==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(saved))session=saved;
 if(!session){
  session=crypto.randomUUID?.();
  if(!session&&crypto.getRandomValues){
   const bytes=crypto.getRandomValues(new Uint8Array(16));
   bytes[6]=(bytes[6]&15)|0x40;
   bytes[8]=(bytes[8]&63)|0x80;
   session=Array.from(bytes,(n,i)=>([4,6,8,10].includes(i)?'-':'')+n.toString(16).padStart(2,'0')).join('');
  }
  if(!session)session=Date.now().toString(36)+Math.random().toString(36).slice(2);
  set('sessionStorage',SID,session);
 }
 }
 return session;
}
// A tab ID is not a PostHog session. Encode the session start (Unix ms) in a UUIDv7.
function newSessionId(now){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 for(let i=5;i>=0;i--){bytes[i]=now%256;now=Math.floor(now/256);}
 bytes[6]=(bytes[6]&15)|0x70;
 bytes[8]=(bytes[8]&63)|0x80;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
function sessionContext(now,event){
 // Re-read on every event so a restored document follows the active tab session.
 const stored=get('sessionStorage',WEB_SESSION);
 let state=webSession;
 if(stored!==null){
  try{state=JSON.parse(stored);}catch{state=null;}
 }
 const valid=typeof state?.id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(state.id);
 const start=valid?parseInt(state.id.slice(0,13).replace('-',''),16):NaN;
 const active=valid&&Number.isSafeInteger(state.last)&&start<=state.last&&state.last<=now&&
  now-state.last<IDLE&&now-start<MAX_AGE;
 const id=active?state.id:newSessionId(now);
 // Retain only the existence of a permitted milestone in this session. A visit
 // to the tools page, a guide or a support link is not a tool milestone.
 let toolSeen=active && typeof state.toolSeen==='boolean' ? state.toolSeen : null;
 if(!active && event==='site_visit' && (stored===null || valid))toolSeen=false;
 if(toolMilestones.has(event))toolSeen=true;
 webSession={id,last:now,toolSeen};
 const encoded=JSON.stringify(webSession);
 set('sessionStorage',WEB_SESSION,encoded);
 // A page without reliable tab storage cannot exclude previous usage.
 const reliable=get('sessionStorage',WEB_SESSION)===encoded;
 const journey=toolSeen===true?'after_utility':reliable&&toolSeen===false?'direct':'unknown';
 return {id,journey};
}
function send(payload){
 if(!hasConsent()||sensitive||location.hostname!==productionHost||!payload.api_key)return;
 // Hold only attempts known not to have left this document. Never retry an ambiguous POST.
 if(window.navigator?.onLine===false){
  if(offline.length<50)offline.push(payload);
  return;
 }
 try{
  fetch('https://us.i.posthog.com/i/v0/e/',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
   credentials:'omit',referrerPolicy:'no-referrer',keepalive:true
  }).catch(()=>{});
 }catch{}
}
window.addEventListener('online',()=>{
 const pending=offline;offline=[];
 for(const payload of pending){
  if(Date.now()-Date.parse(payload.timestamp)<IDLE)send(payload);
 }
});
function transport(payload,now,sid){
 if(location.hostname!==productionHost||!payload.api_key||!hasConsent()||sensitive)return;
 const context={$host:productionHost,measurement_version:VERSION};
 if(sid)context.$session_id=sid;
 payload.timestamp=new Date(now).toISOString();
 Object.assign(payload.properties,context);
 send(payload);
 // Native views are transport-only: the GA4 bridge sees only the legacy site_visit.
 if(payload.event!=='site_visit'||!sid)return;
 send({api_key:payload.api_key,event:'$pageview',timestamp:payload.timestamp,properties:{
  ...context,distinct_id:payload.properties.distinct_id,$process_person_profile:false,
  $geoip_disable:true,$ip:null,$pathname:path,$current_url:'https://'+productionHost+path,
  page,release:payload.properties.release
 }});
}
// A hint for this eligible visit only. Never persist a referrer or forward it to a form.
// Explicit campaign tags and ad identifiers take precedence over referral heuristics.
function markedEntry(){
 const excluded=new Set(['gclid','gbraid','wbraid','dclid','gad_source','gad_campaignid','fbclid','msclkid']);
 for(const k of new URLSearchParams(location.search).keys()){
  const name=k.toLowerCase();
  if(name.startsWith('utm_')||excluded.has(name))return true;
 }
 return false;
}
function entryChannel(){
 if(sensitive||!hasConsent()||!document.referrer)return;
 if(markedEntry())return;
 try{
  const ref=new URL(document.referrer);
  if(ref.username||ref.password)return;
  if(ref.protocol==='https:'&&['https://www.bing.com','https://bing.com'].includes(ref.origin))return 'bing';
  if(['https://www.google.com.br','https://google.com.br','https://www.google.com','https://google.com'].includes(ref.origin))return 'google';
  if(['https://www.instagram.com','https://instagram.com','https://l.instagram.com'].includes(ref.origin))return 'instagram';
 }catch{}
}
function attribution(){
 if(!hasConsent()){remove('sessionStorage',ATTR);return {}}
 if(sensitive)return {};
 const q=new URLSearchParams(location.search),fields=['source','medium','campaign','content'];let raw={};
 // A new explicit campaign replaces the complete set, preventing mixed attribution.
 if(fields.some(field=>q.has('utm_'+field)))fields.forEach(field=>{raw[field]=q.get('utm_'+field)});
 else{try{raw=JSON.parse(get('sessionStorage',ATTR)||'{}')}catch{}}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};const a={};
 raw={...raw};if(raw.source==='ig')raw.source='instagram';if(raw.source==='fb')raw.source='facebook';if(raw.content==='link_in_bio')raw.content='bio';
 if(['instagram','whatsapp','google','facebook','tiktok','direct'].includes(raw.source))a.source=raw.source;
 if(['social','organic','cpc','referral','bio','story','reel','paid_social','organic_social'].includes(raw.medium))a.medium=raw.medium;
 if(typeof raw.campaign==='string'&&/^lr-\d{6,12}$/.test(raw.campaign))a.campaign=raw.campaign;
 if(typeof raw.content==='string'&&(/^(bio|story|reel)$/.test(raw.content)||/^(r|c|s|seo|ad)-[0-9]{2}(?:-[ab])?$/.test(raw.content)))a.content=raw.content;
 set('sessionStorage',ATTR,JSON.stringify(a));return a;
}
function push(event,p={}){if(!hasConsent()||sensitive||!allowed.has(event))return false;
 if(event==='commercial_request_saved'&&(p.backend_confirmed!==true||p.duplicate===true))return false;
 if(toolMilestones.has(event)&&!toolPage)return false;
 // Support links on training and diet pages are outside commercial measurement.
 if(educational&&(event==='whatsapp_open_click'||(event==='cta_interaction'&&p.action==='whatsapp')))return false;
 if(event==='utility_registration_confirmed'&&(p.backend_confirmed!==true||p.duplicate===true))return false;
 if(recorded.has(event)){
  // A user can restart a tool in a long-lived tab after the session expires.
  // Refresh the observed path without replaying a result, registration or visit.
  if((event==='utility_started'||event==='utility_result_displayed')&&location.hostname===productionHost){
   try{sessionContext(Date.now(),event);}catch{}
  }
  return false;
 }
 if(event==='web_vital'&&(!['LCP','CLS','INP'].includes(p.metric)||!Number.isFinite(p.value)||p.value<0||p.value>600000||!['good','needs-improvement','poor'].includes(p.rating)))return false;
 // A new campaign on a guide must not leave a previous commercial tag in this tab.
 // Clear old tags once on arrival. The form only reads its own approved fields.
 if(event==='site_visit'&&markedEntry()){
  remove('sessionStorage',ATTR);
  clearCampaign();
 }
 const data={page,release:'lander-rio-20261222-mensuracao-v1',...attribution()};
 if(event==='site_visit'){
  const channel=entryChannel();
  if(channel){
   // Never mix a prior tab campaign with an untagged arrival from a known domain.
   remove('sessionStorage',ATTR);
   clearCampaign();
   for(const field of ['source','medium','campaign','content'])delete data[field];
   data.entry_channel=channel;
  }
 }
 if(['geral','atacado','varejo','suporte'].includes(p.profile))data.profile=p.profile;
 if(['hero','header','profile-card','optional-context','closing','mobile-sticky','floating','fallback','whatsapp-web','content','rox','brand-directory'].includes(p.placement))data.placement=p.placement;
 if(['whatsapp','choose-profile','subject_changed','tool-training','tool-nutrition','tools-nav','tools-hero','open-diary','official-channel','review-faq','download-diario-de-treino-csv','download-lista-de-compras-semanal-csv','download-lista-de-compras-semanal-pdf','open-training-sheet','download-training-sheet','print-training-sheet'].includes(p.action))data.action=p.action;
 if(['offline','unknown','handoff','privacy','clinical'].includes(p.mode))data.rox_mode=p.mode;
 if(event==='web_vital'){data.metric=p.metric;data.value=Math.round(p.value*1000)/1000;data.rating=p.rating;data.device=window.innerWidth<=600?'mobile':window.innerWidth<=1024?'tablet':'desktop';}
 const now=Date.now();
 let context;
 if(location.hostname===productionHost&&hasConsent()){
  try{context=sessionContext(now,event);}catch{} // No fabricated session without secure randomness.
 }
 if(event==='whatsapp_open_click'||event==='commercial_request_saved'){
  // Same non-identifying bucket for both destinations. Never trust caller input.
  data.contact_path=context?.journey||'unknown';
 }
 if(!educational&&event!=='web_vital')data.contact_reference=getContactReference();if(page==='guide')data.guide=guideId;const payload={api_key:window.LR_PUBLIC_ANALYTICS_TOKEN,event,properties:{distinct_id:identity(),...data,$process_person_profile:false,$geoip_disable:true,$ip:null}};
 // Retain only event names in memory so a renewed opt-in cannot recount this document.
 if(event==='site_visit'||toolMilestones.has(event))recorded.add(event);
 const entry=Object.freeze({event,...data});
 events.push(entry);
 if(events.length>100)events.splice(events[0].event==='site_visit'?1:0,1);
 window.dispatchEvent(new CustomEvent('lander:measurement',{detail:entry}));
 // A listener can revoke consent while handling the event.
 if(!hasConsent()){clearMeasurementSession();events=[];return false;}
 // The two transports are independent. A blocked Google API cannot break a link.
 try{subscriber?.(entry);}catch{}
 transport(payload,now,context?.id);
 return true;}
function getContactReference(){if(!hasConsent()||sensitive||educational)return null;return 'LR-'+identity().replace(/[^a-z0-9]/gi,'').slice(0,12).toUpperCase();}
function visit(){push('site_visit');}
function applyConsent(value){consent=validConsent(value);document.querySelector('#lr-privacy')?.remove();if(consent!=='granted'){clearMeasurementSession();events=[];}else visit();window.dispatchEvent(new CustomEvent('lander:consent',{detail:{consent}}));}
function choose(value){const focusedInBanner=document.querySelector('#lr-privacy')?.contains(document.activeElement);set('localStorage',KEY,value);
 if(value==='denied'&&get('localStorage',KEY)==='granted'){
  // A full store may still allow deletion. Keep a tab veto if it does not.
  remove('localStorage',KEY);
  set('sessionStorage',DENIED,'1');
 }else if(value===get('localStorage',KEY))remove('sessionStorage',DENIED);
 applyConsent(value==='denied'?'denied':storedChoice());if(focusedInBanner){const target=preferenceTrigger?.isConnected?preferenceTrigger:document.querySelector('[data-privacy-open]');target?.focus({preventScroll:true});}preferenceTrigger=null;}
function syncConsent(){applyConsent(storedChoice());if(!consent&&!sensitive)show();}
window.addEventListener('storage',event=>{if(event.key===KEY||event.key===null)syncConsent();});
// A restored page can miss a revocation while frozen in the back/forward cache.
window.addEventListener('pageshow',event=>{
 if(!event.persisted)return;
 if(!hasConsent()){syncConsent();return;}
 if(session&&session!==get('sessionStorage',SID)){session=null;webSession=null;events=[];clearContactReferences();}
});
function show(){if(document.querySelector('#lr-privacy'))return;const box=document.createElement('aside');box.id='lr-privacy';box.className='privacy-bar';box.setAttribute('aria-label','Preferências de privacidade');box.innerHTML='<div class="wrap privacy-inner"><p>Podemos medir visitas, cliques e desempenho? Os dados dos formulários ficam fora dessa análise. <a href="/privacidade">Saiba mais</a>.</p><div class="privacy-actions"><button type="button" data-choice="denied">Só essenciais</button><button type="button" data-choice="granted">Permitir medição</button></div></div>';
 const footer=document.querySelector('footer');(footer||document.body).insertAdjacentElement(footer?'beforebegin':'beforeend',box);box.addEventListener('click',e=>{const b=e.target.closest('[data-choice]');if(b)choose(b.dataset.choice)});}
// One bridge per document. Only entries accepted in the current consent period
// can be drained when the deferred bridge arrives after the first interaction.
function subscribe(callback){
 if(subscriber||typeof callback!=='function')return;
 subscriber=callback;
 if(hasConsent()&&!sensitive)for(const entry of events.slice()){
  if(!hasConsent())break;
  callback(entry);
 }
}
window.LanderMeasurement={push,subscribe,getContactReference,getAttribution:()=>({...attribution()}),getSnapshot:()=>events.map(e=>({...e})),getConsent:()=>consent,isEnabled:()=>hasConsent()&&!sensitive,showPreferences:show};
document.addEventListener('click',e=>{const a=e.target.closest('[data-privacy-open]');if(a){e.preventDefault();preferenceTrigger=a;show();document.querySelector('#lr-privacy button').focus({preventScroll:true});}});
// Commerce owns anchor tracking on pages where it is present. Public
// editorial downloads and print buttons also work without the commerce UI.
document.addEventListener('click',event=>{
 const control=event.target.closest('a[data-cta],button[data-cta]');
 if(!control||(control.tagName==='A'&&window.LanderCommerceBound))return;
 push('cta_interaction',{action:control.dataset.cta,placement:'content'});
});
window.addEventListener('lander:utility-started',()=>push('utility_started'));
window.addEventListener('lander:utility-result',()=>push('utility_result_displayed'));
window.addEventListener('lander:registration-confirmed',event=>{if(event.detail?.backend_confirmed===true&&event.detail.duplicate!==true)push('utility_registration_confirmed',{backend_confirmed:true})});
if(!consent&&!sensitive)show();visit();
window.LanderGA4?.connect?.();
})();
