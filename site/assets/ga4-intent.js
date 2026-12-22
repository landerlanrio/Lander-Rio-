/* Bridge for RC9's existing consent and validated measurement events. No new click listener. */
(()=>{'use strict';
 if(window.LanderGA4)return;
 const id='G-C3HWDYKEJK';
 let initialized=false,granted=false,pageSent=false;const seen=new WeakSet();
 let searchReferrer='',loader='idle',retried=false,connected=false;
 const names=new Set(['cta_interaction','profile_selected','whatsapp_open_click','utility_started','utility_result_displayed','utility_registration_confirmed','commercial_request_saved','guide_share','rox_opened','hero_view','wholesale_selected','retail_selected']);
 const pages=new Set(['home','wholesale','retail','contact','business','delivery','faq','about','tools','training_sheet','training','nutrition','content','guide']);
 const values={profile:['geral','atacado','varejo','suporte'],placement:['hero','header','profile-card','optional-context','closing','mobile-sticky','floating','fallback','whatsapp-web','content','rox','brand-directory'],action:['whatsapp','choose-profile','subject_changed','tool-training','tool-nutrition','tools-nav','tools-hero','open-diary','official-channel','review-faq','download-diario-de-treino-csv','download-lista-de-compras-semanal-csv','download-lista-de-compras-semanal-pdf','open-training-sheet','download-training-sheet','print-training-sheet']};
 function permitted(){const config=window.LanderGA4Config||{};return config.enabled===true&&config.enhancedMeasurementReviewed===true&&location.hostname==='landerrio.com.br'&&window.LanderMeasurement?.isEnabled()===true;}
 function tag(){window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};window.gtag.apply(window,arguments);}
 function cleanLocation(){return 'https://landerrio.com.br'+location.pathname;}
 // Keep free-form referrers, search terms and ad identifiers out of analytics.
 const searchOrigins=new Set(['https://www.bing.com','https://bing.com','https://google.com','https://www.google.com','https://google.com.br','https://www.google.com.br']);
 const clickIds=new Set(['gclid','gbraid','wbraid','dclid','gad_source','gad_campaignid','fbclid','msclkid']);
 function approvedSearchOrigin(){
  if(!document.referrer)return '';
  for(const key of new URLSearchParams(location.search).keys()){
   const name=key.toLowerCase();
   if(name.startsWith('utm_')||clickIds.has(name))return '';
  }
  try{
   const referrer=new URL(document.referrer);
   if(referrer.protocol==='https:'&&!referrer.username&&!referrer.password&&searchOrigins.has(referrer.origin))return referrer.origin+'/';
  }catch{}
  return '';
 }
 function landingCampaign(){
  // Use the existing measurement allowlist. Only explicit source/medium pairs can override GA4.
  const query=new URLSearchParams(location.search);
  if(!query.has('utm_source')||!query.has('utm_medium'))return {};
  const attribution=window.LanderMeasurement.getAttribution?.();
  if(!attribution?.source||!attribution.medium)return {};
  const fields={campaign_source:attribution.source,campaign_medium:attribution.medium};
  if(attribution.campaign)fields.campaign_name=attribution.campaign;
  if(attribution.content)fields.campaign_content=attribution.content;
  return fields;
 }
 function load(){
  if(!permitted())return;
  if(window.navigator?.onLine===false){loader='offline';return;}
  const script=document.createElement('script');
  script.async=true;
  script.src='https://www.googletagmanager.com/gtag/js?id='+id;
  script.referrerPolicy='no-referrer';
  loader='loading';
  script.onload=()=>{loader='loaded';};
  script.onerror=()=>{
   loader=window.navigator?.onLine===false?'offline':'failed';
   script.remove?.();
  };
  try{document.head.appendChild(script);}catch{loader='failed';}
 }
 window.addEventListener('online',()=>{
  if(loader==='offline'&&permitted()&&!retried){retried=true;load();}
 });
 const denied={ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
 function start(){
  if(!permitted())return false;
  if(!initialized){
   if(window.gtag||document.querySelector('script[src*="googletagmanager.com"]')){
    loader='conflict';return false;
   }
   initialized=true;
   tag('consent','default',{...denied,analytics_storage:'denied'});
  }
  if(!granted){
   window['ga-disable-'+id]=false;
   tag('consent','update',{...denied,analytics_storage:'granted'});
   granted=true;
  }
  if(loader==='idle'||loader==='conflict'){
   tag('js',new Date());
   searchReferrer=approvedSearchOrigin();
   tag('config',id,{...landingCampaign(),send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:cleanLocation(),page_referrer:searchReferrer,page_title:'LANDERLAN RIO'});
   load();
  }else if(loader==='offline'&&window.navigator?.onLine!==false&&!retried){
   retried=true;load();
  }
  return true;
 }
 function send(data){
  if(!data||typeof data!=='object'||seen.has(data)||!pages.has(data.page)||(!names.has(data.event)&&data.event!=='site_visit')||!start())return false;
  seen.add(data);
  let event=data.event;if(event==='site_visit'){if(pageSent)return false;pageSent=true;event='page_view';}
  // This upstream event requires backend_confirmed=true in measurement-v23-2.js.
  if(event==='utility_registration_confirmed')event='generate_lead';
  const params={send_to:id,page_location:cleanLocation(),page_referrer:searchReferrer,page_title:'LANDERLAN RIO',page_type:data.page,measurement_version:'web-20261222-v4'};
  if(event==='whatsapp_open_click'||event==='commercial_request_saved'){
   params.contact_path=['direct','after_utility'].includes(data.contact_path)?data.contact_path:'unknown';
  }
  for(const [key,options]of Object.entries(values))if(options.includes(data[key]))params[key]=data[key];
  if(event==='generate_lead')params.lead_type='utility_registration';
  if(window.LanderGA4Config.debug===true)params.debug_mode=true;
  tag('event',event,params);return true;
 }
 function consent(){
  if(permitted()){start();return;}
  if(!initialized||!granted)return;
  granted=false;
  window['ga-disable-'+id]=true;
  // A delayed script must not drain a prior opt-in after a revoke/regrant.
  if(loader!=='loaded'){
   const queue=window.dataLayer;
   for(let i=queue.length-1;i>=0;i--){
    const command=queue[i];
    if(command[0]==='event'&&command[2]?.send_to===id)queue.splice(i,1);
    if(command[0]==='consent'&&command[2]?.analytics_storage==='granted')queue.splice(i,1);
   }
  }
  tag('consent','update',{...denied,analytics_storage:'denied'});
 }
 function connect(){
  if(connected||!window.LanderMeasurement?.subscribe||!window.LanderGA4Config)return;
  connected=true;
  window.LanderMeasurement.subscribe(send);
 }
 window.addEventListener('lander:consent',consent);
 window.LanderGA4=Object.freeze({connect,getStatus:()=>({
  enabled:permitted(),initialized,loader,consent:granted?'granted':'denied',measurementId:id
 })});
 connect();
})();
