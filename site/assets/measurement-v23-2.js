window.LR_PUBLIC_ANALYTICS_TOKEN='phc_w67bCNxbz4BhPM23ZKmkHQbxzCYL5kiqTUTbhX2Eq3Du';
/* Minimal, consent-based event transport. No autocapture, session replay or advertising. */
(()=>{'use strict';
// A second inclusion must not repeat the initial visit or install a second listener.
if(window.LanderMeasurement)return;
const productionHost='landerrio.com.br';
const KEY='lr_measurement_consent_v20',SID='lr_measurement_session_v20',ATTR='lr_attribution_v20';
const allowed=new Set(['site_visit','cta_interaction','profile_selected','whatsapp_open_click','utility_started','utility_result_displayed','utility_registration_confirmed','commercial_request_saved','guide_share','rox_opened','rox_response','web_vital','hero_view','wholesale_selected','retail_selected','brand_interaction']);
const pages={'/':'home','/atacado/':'wholesale','/varejo/':'retail','/contato/':'contact','/business-desk/':'business','/entregas/':'delivery','/perguntas-frequentes/':'faq','/sobre/':'about'};
Object.assign(pages,{'/ferramentas/':'tools','/treino/':'training','/dieta/':'nutrition','/conteudos/':'content'});
// Only reviewed public paths can appear on a native pageview. Never use location.href.
const guideSlugs={
 'seo-01':'como-organizar-semana-treino','seo-02':'diario-de-treino-como-registrar',
 'seo-03':'rir-o-que-significa','seo-04':'academia-lotada-organizar-treino',
 'seo-05':'planejar-compras-refeicoes-semana','seo-06':'alimento-cru-cozido-registro',
 'seo-07':'como-ler-ficha-treino','seo-08':'acompanhar-progresso-treino',
 'seo-15':'descanso-entre-series-hipertrofia'
};
const path=location.pathname,guideId=document.body.dataset.guide;
const guidePath=Object.prototype.hasOwnProperty.call(guideSlugs,guideId)?'/conteudos/'+guideSlugs[guideId]+'/':null;
const page=Object.prototype.hasOwnProperty.call(pages,path)?pages[path]:(guidePath&&path===guidePath?'guide':null),sensitive=!page,toolPage=['training','nutrition'].includes(page);
const toolMilestones=new Set(['utility_started','utility_result_displayed','utility_registration_confirmed']);
const recorded=new Set();
let consent=null,session=null,events=[],preferenceTrigger=null;
const get=(store,k)=>{try{return window[store].getItem(k)}catch{return null}};const set=(store,k,v)=>{try{window[store].setItem(k,v)}catch{}};const remove=(store,k)=>{try{window[store].removeItem(k)}catch{}};
const validConsent=value=>['granted','denied'].includes(value)?value:null;
const WEB_SESSION='lr_ph_session_v1', VERSION='web-20261214';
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
function clearMeasurementSession(){
 webSession=null;
 remove('sessionStorage',WEB_SESSION);
 session=null;
 remove('sessionStorage',SID);
 remove('sessionStorage',ATTR);
 clearContactReferences();
}
consent=validConsent(get('localStorage',KEY));
// Another tab may have revoked consent while this document was closed.
if(consent!=='granted')clearMeasurementSession();
const hasConsent=()=>consent==='granted'&&get('localStorage',KEY)==='granted';
function identity(){if(!session){session=get('sessionStorage',SID);if(!session){session=crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);set('sessionStorage',SID,session);}}return session;}
// A tab ID is not a PostHog session. Encode the session start (Unix ms) in a UUIDv7.
function newSessionId(now){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 for(let i=5;i>=0;i--){bytes[i]=now%256;now=Math.floor(now/256);}
 bytes[6]=(bytes[6]&15)|0x70;
 bytes[8]=(bytes[8]&63)|0x80;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
function sessionId(now){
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
 webSession={id,last:now};
 set('sessionStorage',WEB_SESSION,JSON.stringify(webSession));
 return id;
}
function send(payload){
 if(!hasConsent()||sensitive||location.hostname!==productionHost||!payload.api_key)return;
 try{
  fetch('https://us.i.posthog.com/i/v0/e/',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
   credentials:'omit',referrerPolicy:'no-referrer',keepalive:true
  }).catch(()=>{});
 }catch{}
}
function transport(payload){
 if(location.hostname!==productionHost||!payload.api_key||!hasConsent()||sensitive)return;
 const now=Date.now();
 let sid;
 try{sid=sessionId(now);}catch{} // Retain the legacy event if secure randomness is unavailable.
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
function attribution(){
 if(get('localStorage',KEY)!=='granted'){remove('sessionStorage',ATTR);return {}}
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
 if(event==='commercial_request_saved'&&p.backend_confirmed!==true)return false;
 if(toolMilestones.has(event)&&!toolPage)return false;
 if(event==='utility_registration_confirmed'&&p.backend_confirmed!==true)return false;
 if(recorded.has(event))return false;
 if(event==='web_vital'&&(!['LCP','CLS','INP'].includes(p.metric)||!Number.isFinite(p.value)||p.value<0||p.value>600000||!['good','needs-improvement','poor'].includes(p.rating)))return false;
 const data={page,release:'lander-rio-20261214-web2',...attribution()};if(['geral','atacado','varejo','suporte'].includes(p.profile))data.profile=p.profile;
 if(['hero','header','profile-card','optional-context','closing','mobile-sticky','fallback','content','rox','brand-directory'].includes(p.placement))data.placement=p.placement;
 if(['whatsapp','choose-profile','subject_changed','tool-training','tool-nutrition','tools-nav','tools-hero','open-diary','official-channel','review-faq','download-diario-de-treino-csv','download-lista-de-compras-semanal-csv'].includes(p.action))data.action=p.action;
 if(['offline','unknown','handoff','privacy','clinical'].includes(p.mode))data.rox_mode=p.mode;
 if(event==='web_vital'){data.metric=p.metric;data.value=Math.round(p.value*1000)/1000;data.rating=p.rating;data.device=window.innerWidth<=600?'mobile':window.innerWidth<=1024?'tablet':'desktop';}
 if(!toolPage&&event!=='web_vital')data.contact_reference=getContactReference();if(page==='guide')data.guide=guideId;const payload={api_key:window.LR_PUBLIC_ANALYTICS_TOKEN,event,properties:{distinct_id:identity(),...data,$process_person_profile:false,$geoip_disable:true,$ip:null}};
 // Retain only event names in memory so a renewed opt-in cannot recount this document.
 if(event==='site_visit'||toolMilestones.has(event))recorded.add(event);
 events.push({event,...data});if(events.length>100)events.shift();window.dispatchEvent(new CustomEvent('lander:measurement',{detail:{event,...data}}));
 transport(payload);
 return true;}
function getContactReference(){if(!hasConsent()||sensitive||toolPage)return null;return 'LR-'+identity().replace(/[^a-z0-9]/gi,'').slice(0,12).toUpperCase();}
function visit(){push('site_visit');}
function applyConsent(value){consent=validConsent(value);document.querySelector('#lr-privacy')?.remove();if(consent!=='granted'){clearMeasurementSession();events=[];}else visit();window.dispatchEvent(new CustomEvent('lander:consent',{detail:{consent}}));}
function choose(value){const focusedInBanner=document.querySelector('#lr-privacy')?.contains(document.activeElement);set('localStorage',KEY,value);applyConsent(value);if(focusedInBanner){const target=preferenceTrigger?.isConnected?preferenceTrigger:document.querySelector('[data-privacy-open]');target?.focus({preventScroll:true});}preferenceTrigger=null;}
function syncConsent(){applyConsent(get('localStorage',KEY));if(!consent&&!sensitive)show();}
window.addEventListener('storage',event=>{if(event.key===KEY||event.key===null)syncConsent();});
// A restored page can miss a revocation while frozen in the back/forward cache.
window.addEventListener('pageshow',event=>{
 if(!event.persisted)return;
 if(!hasConsent()){syncConsent();return;}
 if(session&&session!==get('sessionStorage',SID)){session=null;webSession=null;events=[];clearContactReferences();}
});
function show(){if(document.querySelector('#lr-privacy'))return;const box=document.createElement('aside');box.id='lr-privacy';box.className='privacy-bar';box.setAttribute('aria-label','Preferências de privacidade');box.innerHTML='<div class="wrap privacy-inner"><p>Podemos medir visitas, cliques e desempenho? Os dados dos formulários ficam fora dessa análise. <a href="/privacidade">Saiba mais</a>.</p><div class="privacy-actions"><button type="button" data-choice="denied">Só essenciais</button><button type="button" data-choice="granted">Permitir medição</button></div></div>';
 const footer=document.querySelector('footer');(footer||document.body).insertAdjacentElement(footer?'beforebegin':'beforeend',box);box.addEventListener('click',e=>{const b=e.target.closest('[data-choice]');if(b)choose(b.dataset.choice)});}
window.LanderMeasurement={push,getContactReference,getAttribution:()=>({...attribution()}),getSnapshot:()=>events.map(e=>({...e})),getConsent:()=>consent,isEnabled:()=>hasConsent()&&!sensitive,showPreferences:show};
document.addEventListener('click',e=>{const a=e.target.closest('[data-privacy-open]');if(a){e.preventDefault();preferenceTrigger=a;show();document.querySelector('#lr-privacy button').focus({preventScroll:true});}});
window.addEventListener('lander:utility-started',()=>push('utility_started'));
window.addEventListener('lander:utility-result',()=>push('utility_result_displayed'));
window.addEventListener('lander:registration-confirmed',event=>{if(event.detail?.backend_confirmed===true)push('utility_registration_confirmed',{backend_confirmed:true})});
if(!consent&&!sensitive)show();visit();
})();
