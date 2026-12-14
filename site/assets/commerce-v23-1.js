/* LANDERLAN RIO — direct contact, optional context. No automatic message sending. */
(()=>{'use strict';
// A cached page can include both generations. Install only one set of handlers.
if(window.LanderCommerceBound)return;
window.LanderCommerceBound=true;
const PHONE='5521920043538',body=document.body,menu=document.querySelector('.menu-toggle');
const profiles={geral:'',varejo:'no varejo',atacado:'como revendedor no atacado'};
const subjects={consulta:'Podem me informar disponibilidade e condições de atendimento?',orcamento:'Como posso solicitar um orçamento?',envio:'Gostaria de confirmar as possibilidades de entrega ou envio.',suporte:'Preciso de suporte sobre um atendimento.'};
const select=document.querySelector('#profile-select'),subject=document.querySelector('#subject-select'),city=document.querySelector('#city-input'),volume=document.querySelector('#reseller-volume-select');
let profile=body.dataset.profile||'geral';
const track=(name,params)=>window.LanderMeasurement?.push(name,params);
function message(p=profile){let msg='Olá! Vim pelo site da LANDERLAN RIO.';if(profiles[p])msg+=' Quero atendimento '+profiles[p]+'.';msg+=' '+(subjects[subject?.value]||subjects.consulta);const place=(city?.value||'').trim().replace(/[\r\n\u0000-\u001f]/g,' ').slice(0,60);if(place)msg+=' Minha cidade: '+place+'.';const amount=volume?.value||'';if(p==='atacado'&&amount)msg+=' Volume estimado para revenda: '+amount+'.';return msg;}
function update(){profile=select?.value||profile;const text=message();document.querySelectorAll('[data-dynamic-wa]').forEach(a=>{a.href='https://wa.me/'+PHONE+'?text='+encodeURIComponent(text);a.dataset.profile=profile;});const preview=document.querySelector('#message-preview');if(preview)preview.textContent=text;document.querySelectorAll('[data-wa-web]').forEach(a=>a.href='https://web.whatsapp.com/send?phone='+PHONE+'&text='+encodeURIComponent(text));}
select?.addEventListener('change',()=>{update();track('profile_selected',{profile,placement:'optional-context'})});
subject?.addEventListener('change',()=>{update();track('cta_interaction',{profile,placement:'optional-context',action:'subject_changed'})});city?.addEventListener('input',update);volume?.addEventListener('change',update);if(select)update();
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
