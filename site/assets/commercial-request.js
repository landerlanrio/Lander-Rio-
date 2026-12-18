/* First-party request receipt. Contact fields never enter analytics or browser storage. */
(()=>{'use strict';
const key='lr_commercial_origin_v1', paths=new Set(['/','/varejo/','/atacado/','/contato/','/marcas/']);
const safePath=p=>paths.has(p)?p:'/';
function consented(){
 try{
  // An unpersisted refusal takes precedence over an old grant in storage.
  if(sessionStorage.getItem('lr_measurement_denied_v1')==='1')return false;
  if(typeof window!=='undefined'&&window.LanderMeasurement?.getConsent&&window.LanderMeasurement.getConsent()!=='granted')return false;
  return localStorage.getItem('lr_measurement_consent_v20')==='granted';
 }catch{return false}
}
function origin(){let previous={};try{previous=JSON.parse(sessionStorage.getItem(key)||'{}')}catch{}
 if(!previous||typeof previous!=='object'||Array.isArray(previous))previous={};
 const value={entry_path:safePath(previous.entry_path||location.pathname),page_path:safePath(location.pathname)};
 if(!consented()){
  try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}
  return value;
 }
 const q=new URLSearchParams(location.search),sources=['instagram','whatsapp','google','facebook','tiktok','direct'],mediums=['social','organic','cpc','referral','bio','story','reel','paid_social','organic_social'];
 const explicit=['utm_source','utm_medium','utm_campaign'].some(k=>q.has(k));
 const read=k=>explicit?q.get(k):previous[k];let source=read('utm_source');if(source==='ig')source='instagram';if(source==='fb')source='facebook';
 if(sources.includes(source))value.utm_source=source;if(mediums.includes(read('utm_medium')))value.utm_medium=read('utm_medium');if(/^lr-\d{6,12}$/.test(read('utm_campaign')||''))value.utm_campaign=read('utm_campaign');
 try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}return value;
}
origin();
if(typeof window!=='undefined'){
 window.addEventListener('lander:consent',origin);
 window.addEventListener('storage',event=>{if(!event.key||event.key==='lr_measurement_consent_v20')origin()});
 window.addEventListener('pageshow',origin);
}
const receiptFormat = /^LR-[A-F0-9]{32}$/;
const requestIdFormat = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function newRequestId(){
 if(typeof crypto==='undefined')return null;
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 // Secure UUID v4 for webviews that predate randomUUID. Keep fallback links if Web Crypto is absent.
 if(typeof crypto.getRandomValues!=='function')return null;
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;
 bytes[8]=(bytes[8]&63)|128;
 return Array.from(bytes,(n,i)=>([4,6,8,10].includes(i)?'-':'')+n.toString(16).padStart(2,'0')).join('');
}
const fieldErrors = new Map([
 ['invalid_intent', ['profile', 'Escolha varejo ou atacado para o retorno por e-mail.']],
 ['invalid_email', ['email', 'Preencha o endereço completo, como nome@exemplo.com.']],
 ['invalid_name', ['name', 'Revise o nome ou deixe esse campo em branco. Use até 80 caracteres e evite os sinais < e >.']],
 ['privacy_required', ['privacy_ack', 'Confirme a leitura da política de privacidade para enviar sua solicitação.']]
]);
for(const form of document.querySelectorAll('[data-commercial-request]')){
 const fields=form.querySelector('fieldset'),button=form.querySelector('button[type=submit]'),status=form.querySelector('[role=status]');let pending=false,complete=false,payload=null;
 const assistance=form.querySelector('[data-request-help]');
 // Use the selected channel profile, not the landing page, to recover a request.
 // Keep the exact payload and request ID fixed while a receipt is uncertain.
 let storageKey,id;
 function selectRequest(profile){
   const nextKey='lr_commercial_request_id_'+profile;
   if(nextKey===storageKey&&id)return true;
   let stored;
   try{stored=sessionStorage.getItem(nextKey)}catch{}
   id=requestIdFormat.test(stored||'')?stored:newRequestId();
   if(!id)return false;
   storageKey=nextKey;
   try{sessionStorage.setItem(storageKey,id)}catch{}
   return true;
 }
 if(!selectRequest(form.dataset.profile))continue;
 let retryAt=0,removedCampaign=false,needsReview=false;
 function clearRevokedAttribution(){
  if(payload&&!consented()){
   const {entry_path,page_path}=payload.origin;
   if(Object.keys(payload.origin).some(k=>k.startsWith('utm_')))removedCampaign=true;
   payload.origin={entry_path,page_path};
  }
 }
 if(typeof window!=='undefined'){
  for(const event of ['lander:consent','storage','pageshow'])window.addEventListener(event,clearRevokedAttribution);
 }
 form.addEventListener('input',event=>{
   event.target.removeAttribute('aria-invalid');
   if(!pending&&!complete&&!payload)status.textContent='';
 });
 form.addEventListener('invalid',event=>{
   event.target.setAttribute('aria-invalid','true');
   if(form.querySelector(':invalid:not(fieldset)')===event.target){
     const error=event.target.name==='email'?'invalid_email':event.target.name==='profile'?'invalid_intent':'privacy_required';
     status.textContent=fieldErrors.get(error)[1];
   }
 },true);
 status.id='lr-contact-status';
 for(const field of form.querySelectorAll('input[required],select[required],#request-name'))field.setAttribute('aria-describedby',status.id);
 form.addEventListener('submit',async event=>{event.preventDefault();if(pending||complete||needsReview||Date.now()<retryAt)return;if(!payload&&!form.reportValidity())return;
 if(!payload){
   const f=new FormData(form);
   const profile=f.get('profile')??form.dataset.profile;
   if(!['varejo','atacado'].includes(profile)){
     status.textContent=fieldErrors.get('invalid_intent')[1];
     return;
   }
   if(!selectRequest(profile)){
     status.textContent='Não foi possível preparar a solicitação. Use o WhatsApp ou tente novamente.';
     return;
   }
   payload={request_id:id,profile,intent:f.get('intent'),name:String(f.get('name')||'').trim(),email:String(f.get('email')||'').trim(),origin:origin(),privacy_ack:f.get('privacy_ack')==='on',website:f.get('website')||''};
 }
 clearRevokedAttribution();
 let conflict=false,created=false;
 if(assistance)assistance.hidden=true;
 pending=true;fields.disabled=true;button.disabled=true;form.setAttribute('aria-busy','true');status.textContent='Enviando… Aguarde o protocolo.';
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{const response=await fetch('/api/commercial/lead',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',referrerPolicy:'strict-origin',redirect:'error',body:JSON.stringify(payload),signal:controller.signal});
 if(response.status===429){
  const seconds=Number(response.headers.get('retry-after'));
  if(Number.isInteger(seconds)&&seconds>0&&seconds<=60)retryAt=Date.now()+seconds*1000;
  throw new Error('rate_limited');
 }
 let result;try{result=await response.json()}catch{throw new Error('unconfirmed')}
 if(![200,201].includes(response.status)||result?.ok!==true||result.saved!==true||typeof result.receipt!=='string'||!receiptFormat.test(result.receipt)){
 if(response.status===400){
  payload=null;
  fields.disabled=false;
  const issue=fieldErrors.get(result.error);
  status.textContent=issue ? issue[1] : 'Confira os campos e a confirmação de privacidade antes de enviar.';
  if(issue&&form.elements.namedItem(issue[0])){
   const field=form.elements.namedItem(issue[0]);
   field.setAttribute('aria-invalid','true');
   field.focus();
  }
 }else if(response.status===409){
  conflict=true;
  // Retain the disputed profile and its recovery link until an explicit edit.
  form.dataset.requestConflict='true';
  payload=null;
  if(removedCampaign){
   needsReview=true;
   status.textContent='Pode haver um protocolo anterior. Nenhum novo registro foi criado. Peça à equipe pelo WhatsApp para conferir a solicitação antes de enviar outra.';
   button.textContent='Aguardando conferência';
  }else{
   fields.disabled=false;
   status.textContent='Esta aba já recebeu outra solicitação. Repita os dados anteriores para recuperar o protocolo ou fale com a equipe. Nenhum novo registro foi criado.';
   button.textContent='Conferir dados e tentar novamente';
  }
 }else throw new Error('unconfirmed');
 }else{
  complete=true;
  created=response.status===201&&result.duplicate===false;
  status.textContent='Solicitação recebida. Protocolo '+result.receipt+'. Este código confirma o registro do pedido de contato. A resposta da equipe é uma etapa separada.';
  button.textContent='Solicitação recebida';
  try{if(sessionStorage.getItem(storageKey)===id)sessionStorage.removeItem(storageKey)}catch{}
 }
 }catch{status.textContent='Recebimento ainda não confirmado. Tente novamente com a mesma solicitação. Mantivemos os dados para evitar duplicidade.';button.textContent='Tentar novamente';}
 finally{
  clearTimeout(timer);pending=false;form.setAttribute('aria-busy','false');
  const remaining=retryAt-Date.now();
  button.disabled=complete||needsReview||remaining>0;
  if(!payload&&!needsReview&&!conflict)form.dispatchEvent(new Event('lander:request-editable'));
  // A manual contact option must never submit or forward the form fields.
  if(assistance)assistance.hidden=complete||!(payload||conflict||remaining>0);
  if(remaining>0){
   status.textContent='Recebimento ainda não confirmado. Aguarde '+Math.ceil(remaining/1000)+' segundos antes de tentar novamente.';
   setTimeout(function allowRetry(){
    const delay=retryAt-Date.now();
    if(delay>0)return setTimeout(allowRetry,Math.min(60000,delay));
    if(!pending&&!complete){
     button.disabled=false;
     status.textContent='Você já pode tentar novamente com a mesma solicitação.';
    }
   },remaining);
  }
 }
 if(complete||payload||needsReview||conflict){
   status.tabIndex=-1;
   status.focus({preventScroll:true});
   (assistance&&!assistance.hidden?assistance:status).scrollIntoView({block:'nearest',behavior:'instant'});
 }
 if (complete) {
   const code=status.textContent.match(/LR-[A-F0-9]{32}/)?.[0];
   if (code && navigator.clipboard?.writeText) {
     const copy=document.createElement('button');
     copy.type='button';copy.textContent='Copiar protocolo';
     copy.setAttribute('aria-live','polite');
     copy.addEventListener('click',async()=>{
       try{ await navigator.clipboard.writeText(code);copy.textContent='Protocolo copiado'; }
       catch{copy.textContent='Selecione o código acima para copiar';}
     });
     form.insertAdjacentElement('afterend',copy);
   }
   // A recovered receipt never counts as a new registration.
   if(!created)return;
   // The receipt is already committed and displayed. Telemetry is best effort.
   try {
     window.LanderMeasurement?.push('commercial_request_saved', {
       profile: payload.profile,
       backend_confirmed: true
     });
   } catch {}
 }
 });
 // Expose the form only after JSON submission has a handler.
 form.hidden = false;
 const fallback = form.closest('.commercial-request')?.querySelector('[data-request-fallback]');
 if (fallback) fallback.hidden = true;
}
})();
