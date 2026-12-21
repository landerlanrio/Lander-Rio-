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
const select=document.querySelector('#profile-select'),subject=document.querySelector('#subject-select'),city=document.querySelector('#city-input');
let profile=body.dataset.profile||'geral';
const track=(name,params)=>window.LanderMeasurement?.push(name,params);
// Os dois pontos da home compartilham perfil e cidade somente no DOM.
const fast=document.querySelector('#lr-opcoes');
const shortcut=fast?.parentElement.querySelector('a.lr-orcar');
const destination=fast?.querySelector('#lr-destino');
function update(){
 profile=select?.value||profile;
 const topic=subject?.value || 'consulta';
 const place=(city?.value||'').trim().replace(/[\r\n\u0000-\u001f]/g,' ').slice(0,60);
 const text=enquiry(profile,topic)+(place?' Minha cidade: '+place+'.':'');
 const encoded=encodeURIComponent(text);
 document.querySelectorAll('[data-dynamic-wa],[data-wa-web]').forEach(link=>{
   const web=link.hasAttribute('data-wa-web');
   link.href=(web?'https://web.whatsapp.com/send?phone='+PHONE+'&text=':'https://wa.me/'+PHONE+'?text=')+encoded;
   link.dataset.profile=profile;
 });
 if(fast){
   fast.querySelectorAll('[data-escolha]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.escolha===profile)));
   if(destination.value!==city.value)destination.value=city.value;
   // Este botão consulta o orçamento mesmo se o formulário abaixo estiver em suporte.
   const pricing=enquiry(profile,'orcamento')+(place?' Minha cidade: '+place+'.':'');
   shortcut.href='https://wa.me/'+PHONE+'?text='+encodeURIComponent(pricing);
   shortcut.dataset.profile=profile;
 }
 const preview=document.querySelector('#message-preview');
 if(preview)preview.textContent=text;
 const label=document.querySelector('[data-home-wa-label]');
 if(label)label.textContent=topic==='orcamento'?'Pedir orçamento pelo WhatsApp':'Falar pelo WhatsApp';
}
if(fast && select && subject && city){
 fast.hidden=false;
 fast.querySelectorAll('[data-escolha]').forEach(b=>b.addEventListener('click',()=>{
   select.value=select.value===b.dataset.escolha?'geral':b.dataset.escolha;
   subject.value='orcamento';
   update();
   track('profile_selected',{profile,placement:'profile-card'});
 }));
 destination.addEventListener('input',()=>{city.value=destination.value;subject.value='orcamento';update()});
}
select?.addEventListener('change',()=>{update();track('profile_selected',{profile,placement:'optional-context'})});
subject?.addEventListener('change',()=>{update();track('cta_interaction',{profile,placement:'optional-context',action:'subject_changed'})});city?.addEventListener('input',update);if(select){update();window.addEventListener('pageshow',update);}
function closeMenu(){body.classList.remove('menu-open');menu?.setAttribute('aria-expanded','false');menu?.setAttribute('aria-label','Abrir menu');document.dispatchEvent(new Event('lander:menu-change'));}
menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';body.classList.toggle('menu-open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');if(open)document.querySelector('.main-nav a')?.focus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&body.classList.contains('menu-open')){closeMenu();menu.focus()}});document.addEventListener('click',e=>{if(!e.target.closest('.site-head'))closeMenu()});if(menu||!document.querySelector('#site-menu'))window.addEventListener('resize',()=>{if(window.innerWidth>(body.classList.contains('flagship-2026')?800:600))closeMenu()});document.querySelector('.main-nav')?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;if(a.hasAttribute('data-wa')||a.hasAttribute('data-wa-web')){
 const p=a.dataset.profile||profile,placement=a.hasAttribute('data-wa-web')?'whatsapp-web':a.dataset.placement||'fallback';if((placement==='profile-card'&&!a.classList.contains('lr-orcar'))||a.hasAttribute('data-profile-choice'))track('profile_selected',{profile:p,placement});
 track('cta_interaction',{profile:p,placement,action:'whatsapp'});
 let ref=window.LanderMeasurement?.getContactReference();const url=new URL(a.href);const text=(url.searchParams.get('text')||'').replace(/\nRef\. LR-[A-Z0-9]+$/,'');url.searchParams.set('text',text+(ref?'\nRef. '+ref:''));a.href=url.href;
 track('whatsapp_open_click',{profile:p,placement});
 }else if(a.dataset.cta)track('cta_interaction',{action:a.dataset.cta,placement:'content',profile});});
const sticky=document.querySelector('.mobile-contact');if(sticky){const first=document.querySelector('[data-placement="hero"]')||document.querySelector('main');const target=document.querySelector('.site-footer');if('IntersectionObserver'in window){let past=false,footer=false;const updateSticky=()=>{const editing=/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName||'');const visible=past&&!footer&&!editing&&!body.classList.contains('menu-open');sticky.classList.toggle('visible',visible);sticky.inert=!visible;sticky.setAttribute('aria-hidden',String(!visible));};sticky.inert=true;sticky.setAttribute('aria-hidden','true');document.addEventListener('lander:menu-change',updateSticky);document.addEventListener('focusin',updateSticky);document.addEventListener('focusout',()=>setTimeout(updateSticky,0));menu?.addEventListener('click',updateSticky);new IntersectionObserver(([e])=>{past=!e.isIntersecting&&e.boundingClientRect.top<0;updateSticky()},{threshold:0}).observe(first);new IntersectionObserver(([e])=>{footer=e.isIntersecting;updateSticky()},{threshold:0}).observe(target);}}
})();
