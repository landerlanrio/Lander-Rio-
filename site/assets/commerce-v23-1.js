/* LANDERLAN RIO — direct contact, optional context. No automatic message sending. */
(()=>{'use strict';
// A cached page can include both generations. Install only one set of handlers.
if(window.LanderCommerceBound)return;
window.LanderCommerceBound=true;
const PHONE='5521920043538',body=document.body,menu=document.querySelector('.menu-toggle');
const profiles={geral:'',varejo:'no varejo',atacado:'no atacado'};
function enquiry(p,topic){
 const channel = profiles[p] ? ' ' + profiles[p] : '';
 const intro = 'Olá! Vim pelo site da LANDERLAN RIO. ';
 switch(topic){
  case 'orcamento':
   return intro + 'Quero um orçamento' + channel + '. ' + (p === 'atacado' ?
    'Podem informar o pedido mínimo, o valor por quantidade e o frete?' :
    'Podem confirmar o valor com frete e o prazo de entrega?');
  case 'envio': return intro + 'Quero consultar o frete e o prazo de entrega' + channel + '.';
  case 'suporte': return intro + 'Preciso de ajuda com um atendimento' + channel + '.';
  default: return intro + 'Gostaria de consultar a disponibilidade' + channel + ' e as condições de atendimento.';
 }
}
const select=document.querySelector('#profile-select'),subject=document.querySelector('#subject-select'),city=document.querySelector('#city-input'),volume=document.querySelector('#reseller-volume-select');
let profile=body.dataset.profile||'geral';
const track=(name,params)=>window.LanderMeasurement?.push(name,params);
const preview = document.querySelector('#message-preview');
function message(p = profile){
 const place = (city?.value || '').trim().replace(/[\r\n\u0000-\u001f]/g,' ').slice(0,60);
 const amount = p === 'atacado' && volume?.value;
 let msg = enquiry(p,subject?.value);
 if(place)msg += ' Minha cidade: ' + place + '.';
 if(amount)msg += ' Quantidade estimada: ' + amount + '.';
 return msg;
}
const request = document.querySelector('[data-commercial-request]');
const emailProfile = request?.querySelector('#request-profile');
const emailIntent = request?.querySelector('#request-intent');
const profileNames = {varejo:'varejo', atacado:'atacado'};
const subjectNames = {consulta:'Disponibilidade', orcamento:'Orçamento', envio:'Entrega ou envio', suporte:'Suporte'};
function update(){
 profile = select?.value || profile;
 const text = message();
 const channel = profileNames[profile];
 const raw = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text);
 document.querySelectorAll('[data-dynamic-wa],a[data-wa][data-placement="hero"],a[data-wa][data-placement="closing"],[data-request-fallback] [data-wa]').forEach(link => {
   link.href = raw;
   link.dataset.profile = profile;
 });
 const label = document.querySelector('[data-wa-label]');
 if(label){
   const action = {orcamento:'Pedir orçamento',consulta:'Ver disponibilidade',envio:'Consultar entrega',suporte:'Pedir suporte'}[subject.value];
   label.textContent = action + (channel && channel !== body.dataset.profile ? ' no ' + channel : ' pelo WhatsApp');
 }
 const heading = document.querySelector('[data-wa-heading]');
 if(heading)heading.textContent = channel ? 'Fale com o ' + channel : 'Fale com a equipe';
 if(preview)preview.textContent = text;
 document.querySelectorAll('[data-wa-web]').forEach(link => {
   link.href = 'https://web.whatsapp.com/send?phone=' + PHONE + '&text=' + encodeURIComponent(text);
   link.dataset.profile = profile;
 });
 // The mailto fallback receives only fixed labels, never WhatsApp text, city or quantity.
 const mailto = document.querySelector('#consulta a[href^="mailto:"]');
 if(mailto){
   const dest = mailto.getAttribute('href').split('?')[0];
   const topic = (channel ? channel.toUpperCase() : 'Atendimento') + ' — ' + subjectNames[subject.value];
   mailto.setAttribute('href', dest + '?subject=' + encodeURIComponent(topic));
 }
 if(volume)volume.closest('.r2-volume').hidden = profile !== 'atacado';
 // An in-flight or confirmed request is independent of later WhatsApp changes.
 if(!emailProfile || !emailIntent || request.querySelector('fieldset').disabled || request.dataset.requestConflict==='true')return;
 if(channel && !emailProfile.value && emailProfile.hasAttribute('aria-invalid')){
   emailProfile.removeAttribute('aria-invalid');
   request.querySelector('[role="status"]').textContent = '';
 }
 emailProfile.value = channel || '';
 request.dataset.profile = emailProfile.value;
 emailIntent.value = subject.value;
 const help = request.querySelector('[data-request-help] [data-wa]');
 if(help){
   const prompt = 'Olá! Podem conferir se minha solicitação' + (channel ? ' de ' + channel : '') + ' foi recebida pela LANDERLAN RIO?';
   help.href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(prompt);
   help.dataset.profile = profile;
 }
}
function profileChanged(){
 update();
 track('profile_selected',{profile,placement:'optional-context'});
}
function subjectChanged(){
 update();
 track('cta_interaction',{profile,placement:'optional-context',action:'subject_changed'});
}
select?.addEventListener('change',profileChanged);
subject?.addEventListener('change',subjectChanged);
function readEmailSelection(){
 delete request.dataset.requestConflict;
 select.value = emailProfile.value || 'geral';
 subject.value = emailIntent.value;
}
emailProfile?.addEventListener('change',()=>{
 readEmailSelection();
 profileChanged();
});
emailIntent?.addEventListener('change',()=>{
 readEmailSelection();
 subjectChanged();
});
city?.addEventListener('input',update);
volume?.addEventListener('change',update);
if(select){
 update();
 window.addEventListener('pageshow',update);
 request?.addEventListener('lander:request-editable',update);
}
// A visitor can complete either path without dismissing the measurement notice.
function keepControlVisible(){
 const active = document.activeElement;
 if(!active?.matches('.r2-channels :is(input,select,button,a,summary,[role="status"])'))return;
 const banner = document.querySelector('#lr-privacy')?.getBoundingClientRect();
 const field = active.getBoundingClientRect();
 const view = window.visualViewport;
 const top = view?.offsetTop || 0;
 let bottom = top + (view?.height || innerHeight);
 if(banner && banner.right > field.left && banner.left < field.right)bottom = Math.min(bottom,banner.top);
 if(field.bottom > bottom - 8 && field.height + 16 < bottom - top){
   window.scrollBy({top:Math.ceil(field.bottom - bottom + 12),behavior:'instant'});
 }
}
document.addEventListener('focusin',()=>requestAnimationFrame(keepControlVisible));
window.visualViewport?.addEventListener('resize',keepControlVisible);
function closeMenu(){body.classList.remove('menu-open');menu?.setAttribute('aria-expanded','false');menu?.setAttribute('aria-label','Abrir menu');document.dispatchEvent(new Event('lander:menu-change'));}
menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';body.classList.toggle('menu-open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');if(open)document.querySelector('.main-nav a')?.focus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&body.classList.contains('menu-open')){closeMenu();menu.focus()}});document.addEventListener('click',e=>{if(!e.target.closest('.site-head'))closeMenu()});window.addEventListener('resize',()=>{if(window.innerWidth>600)closeMenu()});document.querySelector('.main-nav')?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;if(a.hasAttribute('data-wa')||a.hasAttribute('data-wa-web')){
 const p=a.dataset.profile||profile,placement=a.hasAttribute('data-wa-web')?'whatsapp-web':a.dataset.placement||'fallback';if(placement==='profile-card'||a.hasAttribute('data-profile-choice'))track('profile_selected',{profile:p,placement});
 track('cta_interaction',{profile:p,placement,action:'whatsapp'});
 let ref=window.LanderMeasurement?.getContactReference();const url=new URL(a.href);const text=(url.searchParams.get('text')||'').replace(/\nRef\. LR-[A-Z0-9]+$/,'');url.searchParams.set('text',text+(ref?'\nRef. '+ref:''));a.href=url.href;
 track('whatsapp_open_click',{profile:p,placement});
 }else if(a.dataset.cta)track('cta_interaction',{action:a.dataset.cta,placement:'content',profile});});
const sticky=document.querySelector('.mobile-contact');if(sticky){const first=document.querySelector('[data-placement="hero"]')||document.querySelector('main');const target=document.querySelector('.site-footer');if('IntersectionObserver'in window){let past=false,footer=false;const updateSticky=()=>{const editing=/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName||'');const visible=past&&!footer&&!editing&&!body.classList.contains('menu-open');sticky.classList.toggle('visible',visible);sticky.inert=!visible;sticky.setAttribute('aria-hidden',String(!visible));};sticky.inert=true;sticky.setAttribute('aria-hidden','true');document.addEventListener('lander:menu-change',updateSticky);document.addEventListener('focusin',updateSticky);document.addEventListener('focusout',()=>setTimeout(updateSticky,0));menu?.addEventListener('click',updateSticky);new IntersectionObserver(([e])=>{past=!e.isIntersecting&&e.boundingClientRect.top<0;updateSticky()},{threshold:0}).observe(first);new IntersectionObserver(([e])=>{footer=e.isIntersecting;updateSticky()},{threshold:0}).observe(target);}}
})();
